"""
Brel Tools Optimisation Agent
──────────────────────────────
1. Fetches PostHog behaviour data from tools.martinaperez.com
2. Reads the codebase (pages, components)
3. Uses Claude to produce prioritised improvement suggestions
4. You approve/modify each suggestion
5. Agent writes the approved changes to the repo
"""

import os
import json
from datetime import datetime, timedelta
from dotenv import load_dotenv
import requests
import anthropic

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), '..', '.env'))

POSTHOG_API_KEY    = os.environ['POSTHOG_API_KEY']
POSTHOG_PROJECT_ID = os.environ['POSTHOG_PROJECT_ID']
POSTHOG_HOST       = os.environ.get('POSTHOG_HOST', 'https://app.posthog.com')
ANTHROPIC_API_KEY  = os.environ['ANTHROPIC_API_KEY']

POSTHOG_HEADERS = {'Authorization': f'Bearer {POSTHOG_API_KEY}'}
BASE      = f'{POSTHOG_HOST}/api/projects/{POSTHOG_PROJECT_ID}'
REPO_ROOT = os.path.join(os.path.dirname(__file__), '..')

OWNER_IP = os.environ.get('OWNER_IP', '')

INTERNAL_URL_PATTERNS = [
    'localhost',
    'lovableproject.com',
    'lovable.app',
]


def is_internal_event(event: dict) -> bool:
    props = event.get('properties', {})
    url   = props.get('$current_url', '') or ''
    ip    = props.get('$ip', '') or ''
    if any(p in url for p in INTERNAL_URL_PATTERNS):
        return True
    if OWNER_IP and ip == OWNER_IP:
        return True
    return False


def is_internal_session(recording: dict) -> bool:
    url = recording.get('start_url', '') or ''
    return any(p in url for p in INTERNAL_URL_PATTERNS)


# ─── PostHog helpers ──────────────────────────────────────────────────────────

def ph_get_paginated(endpoint, params=None, max_pages=5):
    params = params or {}
    results, url, page = [], f'{BASE}/{endpoint}', 0
    while url and page < max_pages:
        r = requests.get(url, headers=POSTHOG_HEADERS, params=params if page == 0 else None)
        r.raise_for_status()
        data = r.json()
        results.extend(data.get('results', []))
        url  = data.get('next')
        page += 1
    return results


def collect_posthog():
    print('── Collecting PostHog data...')
    after = (datetime.utcnow() - timedelta(days=90)).strftime('%Y-%m-%d')

    all_events  = ph_get_paginated('events/', params={'limit': 100, 'after': after}, max_pages=10)
    raw_events  = [e for e in all_events if not is_internal_event(e)]
    filtered_count = len(all_events) - len(raw_events)
    if filtered_count:
        print(f'   Filtered out {filtered_count} internal events')

    event_summary = {}
    for e in raw_events:
        name = e.get('event', 'unknown')
        event_summary[name] = event_summary.get(name, 0) + 1

    all_recordings = ph_get_paginated('session_recordings/', params={'limit': 100}, max_pages=3)
    filtered_recordings = [r for r in all_recordings if not is_internal_session(r)]
    filtered_session_count = len(all_recordings) - len(filtered_recordings)
    if filtered_session_count:
        print(f'   Filtered out {filtered_session_count} internal session recordings')

    sessions = [
        {
            'duration_s':     r.get('recording_duration'),
            'active_s':       r.get('active_seconds'),
            'clicks':         r.get('click_count'),
            'mouse_activity': r.get('mouse_activity_count'),
            'start_url':      r.get('start_url'),
            'console_errors': r.get('console_error_count'),
            'activity_score': r.get('activity_score'),
            'start_time':     r.get('start_time'),
        }
        for r in filtered_recordings
    ]

    vitals_raw = [e for e in raw_events if e.get('event') == '$web_vitals']
    web_vitals = [
        {
            'url':     v['properties'].get('$current_url'),
            'browser': v['properties'].get('$browser'),
            'device':  v['properties'].get('$device_type'),
            'LCP':     v['properties'].get('$web_vitals_LCP_value'),
            'FCP':     v['properties'].get('$web_vitals_FCP_value'),
            'CLS':     v['properties'].get('$web_vitals_CLS_value'),
            'INP':     v['properties'].get('$web_vitals_INP_value'),
            'TTFB':    v['properties'].get('$web_vitals_TTFB_value'),
        }
        for v in vitals_raw
    ]

    exits_raw  = [e for e in raw_events if e.get('event') == '$pageleave']
    page_exits = [
        {
            'url':            e['properties'].get('$current_url'),
            'time_on_page_s': e['properties'].get('$time_on_page_s') or e['properties'].get('$time_spent'),
            'browser':        e['properties'].get('$browser'),
            'device':         e['properties'].get('$device_type'),
            'screen_width':   e['properties'].get('$screen_width'),
            'referrer':       e['properties'].get('$referring_domain'),
        }
        for e in exits_raw
    ]

    pageviews = [
        {
            'url':       e['properties'].get('$current_url'),
            'referrer':  e['properties'].get('$referring_domain'),
            'browser':   e['properties'].get('$browser'),
            'device':    e['properties'].get('$device_type'),
            'country':   e['properties'].get('$geoip_country_name'),
            'timestamp': e.get('timestamp'),
        }
        for e in raw_events if e.get('event') == '$pageview'
    ]

    # ── Session quality classification ────────────────────────────────────────
    def classify_session(s):
        d = s.get('duration_s') or 0
        c = s.get('clicks') or 0
        if d < 5 and c == 0:
            return 'likely_bot'
        if d < 10 and c == 0:
            return 'bounce'
        return 'real'

    for s in sessions:
        s['quality'] = classify_session(s)

    real_sessions   = [s for s in sessions if s['quality'] == 'real']
    bounce_sessions = [s for s in sessions if s['quality'] == 'bounce']
    bot_sessions    = [s for s in sessions if s['quality'] == 'likely_bot']

    real_durations = [s['duration_s'] for s in real_sessions if s.get('duration_s')]
    avg_duration   = round(sum(real_durations) / len(real_durations), 1) if real_durations else None
    max_duration   = max(real_durations, default=None)

    session_summary = {
        'total':               len(sessions),
        'likely_bot':          len(bot_sessions),
        'bounce_under_10s':    len(bounce_sessions),
        'real':                len(real_sessions),
        'real_avg_duration_s': avg_duration,
        'real_max_duration_s': max_duration,
    }

    # ── Top pages ─────────────────────────────────────────────────────────────
    pageview_counts: dict = {}
    for pv in pageviews:
        url  = pv.get('url') or 'unknown'
        path = url.replace('https://tools.martinaperez.com', '').split('?')[0] or '/'
        pageview_counts[path] = pageview_counts.get(path, 0) + 1

    top_pages = sorted(
        [{'path': p, 'pageviews': c} for p, c in pageview_counts.items()],
        key=lambda x: x['pageviews'],
        reverse=True,
    )

    # ── Time on page per URL ──────────────────────────────────────────────────
    time_by_url: dict = {}
    for ex in page_exits:
        url  = ex.get('url') or 'unknown'
        secs = ex.get('time_on_page_s')
        if secs is None:
            continue
        time_by_url.setdefault(url, []).append(secs)

    time_on_page_by_url = {
        url: {
            'samples': len(vals),
            'avg_s':   round(sum(vals) / len(vals), 1),
            'max_s':   max(vals),
        }
        for url, vals in time_by_url.items()
    }

    data = {
        'collected_at':        datetime.utcnow().isoformat(),
        'event_summary':       event_summary,
        'total_events':        len(raw_events),
        'pageviews':           pageviews,
        'sessions':            sessions,
        'session_summary':     session_summary,
        'top_pages':           top_pages,
        'time_on_page_by_url': time_on_page_by_url,
        'web_vitals':          web_vitals,
        'page_exits':          page_exits,
    }

    print(f'   Events: {len(raw_events)} | Sessions: {len(sessions)} (real: {len(real_sessions)}, bots: {len(bot_sessions)}) | Web vitals: {len(web_vitals)}')
    return data


# ─── Codebase reader ──────────────────────────────────────────────────────────

def read_codebase():
    print('── Reading codebase...')
    files_to_read = [
        'index.html',
        'src/App.tsx',
        'src/pages/Index.tsx',
        'src/pages/ColorGenerator.tsx',
        'src/components/HSVColorPicker.tsx',
        'src/components/ResultPanel.tsx',
        'src/components/NavLink.tsx',
        'public/sitemap.xml',
        'public/robots.txt',
    ]
    codebase = {}
    for rel_path in files_to_read:
        full_path = os.path.join(REPO_ROOT, rel_path)
        if os.path.exists(full_path):
            with open(full_path) as f:
                codebase[rel_path] = f.read()
    print(f'   Files read: {len(codebase)}')
    return codebase


# ─── Claude analysis ──────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are a senior product designer and growth strategist reviewing a small utility web app called Brel Tools (tools.martinaperez.com).

Brel Tools is a collection of designer/developer utility tools built with React + TypeScript + Tailwind + Vite. Currently it has two tools:
- A Tailwind colour generator (HSV colour picker → Tailwind palette output) at /
- A px-to-Tailwind spacing converter at /px-to-tailwind

The app belongs to Martina Pérez, a Staff Product Designer. The tools are used by designers and developers. The goals are:
- Drive more traffic (SEO, discoverability, shareability — useful tools get bookmarked and shared)
- Increase return visits (utility tools should be indispensable enough that people come back)
- Potentially grow the tool suite over time

When writing your report, always open with an Executive Data Summary table before the suggestions. The table must include:
- Total pageviews (90 days)
- Top pages by pageview count
- Referral sources breakdown
- Sessions: total / real / likely-bot / bounce
- Real session avg duration
- Time on page per URL (avg and sample count)
- Web vitals: FCP, LCP, INP, TTFB (desktop vs mobile where available)

This summary must be factually accurate. Do not invent or estimate values not in the data.

Your job:
1. Analyse the PostHog behaviour data in the context of a utility tool site.
2. Read the existing codebase to understand what's already there.
3. Produce a list of concrete, prioritised improvement suggestions. Each suggestion must be one of:
   - TYPE: FIX — a change to existing code (UX, copy, performance, tracking)
   - TYPE: NEW_TOOL — a new tool to add to the suite
   - TYPE: SEO — meta tags, structured data, open graph
   - TYPE: TRACKING — new events to track
   - TYPE: CONTENT — a content piece (e.g. blog post, tutorial) to drive traffic

Format your response as a numbered list. For each suggestion:
   SUGGESTION #N
   Type: [type]
   Title: [short title]
   Why: [what data or observation supports this]
   What: [exactly what to do]
   Impact: [traffic / retention / conversion]
   Effort: [low / medium / high]

For NEW_TOOL suggestions, include:
   - Tool name and description
   - Target audience (designer / developer / both)
   - Why this tool would drive return visits or new traffic

End with a brief note on what to watch as usage grows."""


def analyse(posthog_data, codebase):
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)

    prompt = f"""Here is the PostHog behaviour data from Brel Tools (last 90 days):

{json.dumps(posthog_data, indent=2, default=str)}

Here is the current codebase:

{json.dumps({k: v for k, v in codebase.items()}, indent=2)}

Please produce your prioritised improvement suggestions."""

    print('\n── Analysing with Claude...\n')
    print('═' * 65)
    print('  BREL TOOLS OPTIMISATION SUGGESTIONS')
    print('═' * 65 + '\n')

    suggestions_text = ''
    with client.messages.stream(
        model='claude-opus-4-6',
        max_tokens=4096,
        thinking={'type': 'adaptive'},
        system=SYSTEM_PROMPT,
        messages=[{'role': 'user', 'content': prompt}],
    ) as stream:
        for text in stream.text_stream:
            print(text, end='', flush=True)
            suggestions_text += text

    print('\n')
    return suggestions_text


# ─── Approval loop ────────────────────────────────────────────────────────────

def approval_loop(suggestions_text, codebase):
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)

    print('═' * 65)
    print('  APPROVAL — enter suggestion number to act on, or "quit"')
    print('═' * 65)

    while True:
        user_input = input('\nWhich suggestion would you like to action? (number / "skip" / "quit"): ').strip()

        if user_input.lower() == 'quit':
            print('Session ended.')
            break

        if user_input.lower() == 'skip':
            continue

        action_prompt = f"""The user wants to action suggestion #{user_input}.

Here are all the suggestions:
{suggestions_text}

Here is the current codebase:
{json.dumps({k: v for k, v in codebase.items()}, indent=2)}

If this is a FIX, SEO, or TRACKING suggestion:
- Produce the exact file changes needed. For each file, output:
  FILE: <relative path>
  ```tsx
  <complete new file content>
  ```

If this is a NEW_TOOL suggestion:
- Ask Martina for the tool's UX concept and any constraints before writing code.

If this is a CONTENT suggestion:
- Provide a detailed brief: title, structure, key points, SEO angle.
- Do not write the full article — Martina will write it."""

        print(f'\n── Processing suggestion #{user_input}...\n')

        messages = [{'role': 'user', 'content': action_prompt}]
        response_text = ''

        with client.messages.stream(
            model='claude-opus-4-6',
            max_tokens=8096,
            thinking={'type': 'adaptive'},
            system=SYSTEM_PROMPT,
            messages=messages,
        ) as stream:
            for text in stream.text_stream:
                print(text, end='', flush=True)
                response_text += text

        print('\n')
        messages.append({'role': 'assistant', 'content': response_text})

        while True:
            follow_up = input('\nYour response (or "done" to finish this suggestion): ').strip()
            if follow_up.lower() == 'done':
                break

            messages.append({'role': 'user', 'content': follow_up})
            response_text = ''

            with client.messages.stream(
                model='claude-opus-4-6',
                max_tokens=8096,
                thinking={'type': 'adaptive'},
                system=SYSTEM_PROMPT,
                messages=messages,
            ) as stream:
                for text in stream.text_stream:
                    print(text, end='', flush=True)
                    response_text += text

            print('\n')
            messages.append({'role': 'assistant', 'content': response_text})

            if '```' in response_text and 'FILE:' in response_text:
                write = input('\nWrite these changes to the repo? (yes/no): ').strip().lower()
                if write == 'yes':
                    apply_changes(response_text)
                break


def apply_changes(response_text):
    import re
    pattern = r'FILE:\s*([^\n]+)\n```(?:tsx|ts|css|html|json)?\n(.*?)```'
    matches = re.findall(pattern, response_text, re.DOTALL)

    if not matches:
        print('No file changes found to apply.')
        return

    for rel_path, content in matches:
        rel_path  = rel_path.strip()
        full_path = os.path.join(REPO_ROOT, rel_path)
        os.makedirs(os.path.dirname(full_path), exist_ok=True)
        with open(full_path, 'w') as f:
            f.write(content)
        print(f'  ✓ Written: {rel_path}')

    print('\nChanges applied. Review before deploying.')


# ─── Report mode (non-interactive — used by GitHub Actions) ──────────────────

def run_report():
    posthog_data = collect_posthog()
    codebase     = read_codebase()

    out = os.path.join(os.path.dirname(__file__), 'posthog_data.json')
    with open(out, 'w') as f:
        json.dump(posthog_data, f, indent=2, default=str)

    suggestions = analyse(posthog_data, codebase)

    report_path = os.path.join(os.path.dirname(__file__), 'latest-report.md')
    week = datetime.utcnow().strftime('%Y-W%W')
    with open(report_path, 'w') as f:
        f.write(f'# Brel Tools Optimisation Report — {week}\n\n')
        f.write(f'_Generated {datetime.utcnow().strftime("%Y-%m-%d %H:%M")} UTC_\n\n')
        f.write(suggestions)

    print(f'\n── Report saved to {report_path}')
    return report_path, suggestions


# ─── Entry point ─────────────────────────────────────────────────────────────

if __name__ == '__main__':
    import sys
    report_mode = '--report' in sys.argv

    if report_mode:
        run_report()
    else:
        posthog_data = collect_posthog()
        codebase     = read_codebase()

        out = os.path.join(os.path.dirname(__file__), 'posthog_data.json')
        with open(out, 'w') as f:
            json.dump(posthog_data, f, indent=2, default=str)

        suggestions = analyse(posthog_data, codebase)
        approval_loop(suggestions, codebase)
