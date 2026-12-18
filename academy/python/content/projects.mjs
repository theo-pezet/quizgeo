// Canonical registry of multi-file project templates shown on the Projects
// page and exposed to the catalogue. A template is a built project even when
// its module activities are independent exercises rather than sequential
// steps; the map's project list is checked against this registry.
import { CAMPAIGN_REPORT_TEMPLATE } from "./module3-pandas.mjs";
import { AB_REANALYSIS_TEMPLATE } from "./project3.mjs";
import { WEEKLY_REPORT_TEMPLATE } from "./project4.mjs";
import { SEO_CRAWL_AUDIT_TEMPLATE } from "./project5.mjs";
import { API_DATA_PIPELINE_TEMPLATE } from "./project6.mjs";
import { CHURN_MODEL_TEMPLATE } from "./project7.mjs";

export const PROJECT_TEMPLATES = Object.freeze({
  [CAMPAIGN_REPORT_TEMPLATE.id]: CAMPAIGN_REPORT_TEMPLATE,
  [AB_REANALYSIS_TEMPLATE.id]: AB_REANALYSIS_TEMPLATE,
  [WEEKLY_REPORT_TEMPLATE.id]: WEEKLY_REPORT_TEMPLATE,
  [SEO_CRAWL_AUDIT_TEMPLATE.id]: SEO_CRAWL_AUDIT_TEMPLATE,
  [API_DATA_PIPELINE_TEMPLATE.id]: API_DATA_PIPELINE_TEMPLATE,
  [CHURN_MODEL_TEMPLATE.id]: CHURN_MODEL_TEMPLATE,
});

// Template id -> project id in curriculum/python.json. Project 1
// (utm-url-cleaner) is a step-based exercise project and has no template.
export const PROJECT_ID_BY_TEMPLATE = Object.freeze({
  "campaign-report": "campaign-performance-report",
  "ab-reanalysis": "ab-test-reanalysis",
  "weekly-report": "weekly-report-automation",
  "seo-crawl-audit": "seo-crawl-audit",
  "api-data-pipeline": "api-data-pipeline",
  "churn-model": "churn-model-from-scratch",
});

export const AVAILABLE_PROJECT_IDS = Object.freeze(Object.values(PROJECT_ID_BY_TEMPLATE));
