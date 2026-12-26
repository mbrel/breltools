# Brel Tools

Small, practical tools for designers and builders.

![Colour Generator](https://martinaperez.com/building/color-generator-stage-poster.jpg)

**Use them:** [tools.martinaperez.com](https://tools.martinaperez.com)

## The tools

- **[Colour Generator](https://tools.martinaperez.com/colour-generator):** pick a base colour and a mood, and get an accessible colour system with WCAG AA contrast checks, ready to export as CSS, Tailwind or JSON.
- **[n8n Pricing Calculator](https://tools.martinaperez.com/n8n-cost-estimator):** describe or upload an n8n workflow and see its monthly cost, including the n8n Cloud plan and services like OpenAI, Gmail and Slack, at different run volumes. Also available as a [Claude Code skill](https://github.com/mbrel/n8n-cost-estimator).
- **[PX to Tailwind](https://tools.martinaperez.com/px-to-tailwind):** convert pixel values to Tailwind spacing and sizing classes.

## Why it exists

Can accessible colour still feel interesting? The Colour Generator treats accessibility as a starting constraint, not a final check.

## Stack

React, Vite, TypeScript, Tailwind CSS, Supabase (edge function for the cost estimate), PostHog.

## Run it locally

```sh
npm install
npm run dev
```

## About

Designed and built by [Martina Pérez](https://martinaperez.com), Staff Product Designer at n8n.
