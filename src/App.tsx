import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Seo } from "@/components/Seo";
import { PAGES } from "@/seoPages";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import posthog from "posthog-js";
import { PostHogProvider } from "posthog-js/react";
import Index from "./pages/Index";
import ColorGenerator from "./pages/ColorGenerator";
import N8nCostEstimator from "./pages/N8nCostEstimator";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  useEffect(() => {
    posthog.init("phc_Jbyhzaeuudu61odQdQw0Ci1pfMrGaidcEzAgzUW6rMa", {
      api_host: "https://us.i.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: true,
      enable_heatmaps: true,
      capture_performance: { web_vitals: true },
    });
  }, []);

  return (
    <PostHogProvider client={posthog}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Navigate to="/colour-generator" replace />} />
              <Route path="/colour-generator" element={<><Seo {...PAGES["/colour-generator"]} canonicalPath="/colour-generator" /><ColorGenerator /></>} />
              <Route path="/n8n-cost-estimator" element={<><Seo {...PAGES["/n8n-cost-estimator"]} canonicalPath="/n8n-cost-estimator" /><N8nCostEstimator /></>} />
              <Route path="/px-to-tailwind" element={<><Seo {...PAGES["/px-to-tailwind"]} canonicalPath="/px-to-tailwind" /><Index /></>} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </PostHogProvider>
  );
};

export default App;
