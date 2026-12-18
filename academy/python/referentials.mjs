// Immutable evaluation referentials for Python attempts (CP-003).
//
// A referential maps the expected tests/questions of one exercise version to
// the skill each one evidences. It is frozen data, not recomputed from the
// current exercise definitions: older attempts must keep the meaning they had
// when they were recorded.
//
// APPEND-ONLY. Never edit an existing `<exerciseId>@<version>` entry:
// - when an exercise changes (tests, question objectives, skill mapping),
//   bump `version` in its exercise object and ADD a new `<exerciseId>@<version>`
//   entry generated from `objectivesOf(exercise)`;
// - old entries stay exactly as they were so historical proofs remain readable;
// - `academy/python/referentials.test.mjs` fails if a current exercise version
//   is missing or if its frozen entry differs from the current definition;
// - the append-only SHA-256 manifest `referentials.manifest.json` is checked by
//   that test and by `node academy/tools/python-referentials-manifest.mjs`.
//   `--write` only registers new keys; it refuses changed or missing old entries.
//
// `evaluationRef` stored on new attempts names one of these keys. Legacy
// attempts without `evaluationRef` are resolved from their (exerciseId,
// version) pair; if no frozen entry exists, the attempt is reported as
// unresolved rather than being credited or deleted.

const freezeTests = (tests) => Object.freeze(tests);

export const REFERENTIALS = Object.freeze({
  "py0.ctr@1": freezeTests({"test_ctr_value":"python.arithmetic-operators.write","test_printed":"python.python-programs.write"}),
  "py0.text-to-numbers@1": freezeTests({"test_types":"python.variables-and-types.write","test_cpa":"python.variables-and-types.write","test_printed":"python.variables-and-types.write"}),
  "py0.pacing@1": freezeTests({"test_example":"python.arithmetic-operators.write","test_exact_weeks":"python.arithmetic-operators.write","test_new_data":"python.arithmetic-operators.write"}),
  "py0.roas-action@1": freezeTests({"test_examples":"python.conditionals.write","test_limits":"python.conditionals.write","test_no_spend":"python.conditionals.write","test_new_data":"python.conditionals.write"}),
  "py0.conversion-rate@1": freezeTests({"test_example":"python.functions.write","test_no_visits":"python.conditionals.write","test_returns":"python.functions.write","test_new_data":"python.functions.write"}),
  "py0.daily-spend@1": freezeTests({"test_example":"python.loops.write","test_empty":"python.loops.write","test_day_numbers_start_at_1":"python.loops.write","test_new_data":"python.loops.write"}),
  "py0.losing@1": freezeTests({"test_example":"python.lists.write","test_none":"python.lists.write","test_new_data":"python.lists.write"}),
  "py0.runway@1": freezeTests({"test_example":"python.loops.write","test_exact":"python.loops.write","test_no_burn":"python.conditionals.write","test_new_data":"python.loops.write"}),
  "py0.by-channel@1": freezeTests({"test_example":"python.dictionaries.write","test_empty":"python.dictionaries.write","test_new_data":"python.dictionaries.write"}),
  "py0.split-budget@1": freezeTests({"test_simple":"python.dictionaries.write","test_adds_up":"python.arithmetic-operators.write","test_new_data":"python.arithmetic-operators.write"}),
  "py0.report@1": freezeTests({"test_campaign_lines":"python.string-formatting.write","test_no_conversions":"python.conditionals.write","test_total":"python.string-formatting.write"}),
  "py0.channel-summary@1": freezeTests({"test_search":"python.dictionaries.write","test_no_conversions":"python.conditionals.write","test_new_data":"python.dictionaries.write"}),
  "py0.top-campaigns@1": freezeTests({"test_example":"python.lists.write","test_ties_and_short_lists":"python.conditionals.write","test_new_data":"python.lists.write"}),
  "py0.budget-printout@1": freezeTests({"test_printed":"python.python-programs.write","test_types":"python.variables-and-types.write"}),
  "py1.campaign-name@1": freezeTests({"test_examples":"python.string-methods.write","test_empty":"python.string-methods.write","test_new_data":"python.string-methods.write"}),
  "py1.kpi-line@1": freezeTests({"test_examples":"python.string-formatting.write","test_new_data":"python.string-formatting.write"}),
  "py1.query-pairs@1": freezeTests({"test_example":"python.string-methods.write","test_edges":"python.string-methods.write","test_new_data":"python.string-methods.write"}),
  "py1.urls@1": freezeTests({"test_example":"python.urls-and-tracking-parameters.write","test_decoding":"python.urls-and-tracking-parameters.write","test_new_data":"python.urls-and-tracking-parameters.write"}),
  "py1.regex@1": freezeTests({"test_find":"python.regular-expressions.write","test_slug":"python.regular-expressions.write","test_new_data":"python.regular-expressions.write"}),
  "py1.csv-totals@1": freezeTests({"test_example":"python.csv-and-json-stdlib.write","test_new_file":"python.csv-and-json-stdlib.write"}),
  "py1.utm-1@1": freezeTests({"test_is_utm_key":"python.string-methods.write","test_normalise_examples":"python.regular-expressions.write","test_normalise_new_data":"python.regular-expressions.write"}),
  "py1.utm-2@1": freezeTests({"test_valid":"python.urls-and-tracking-parameters.write","test_invalid":"python.exception-handling.write","test_case_of_scheme":"python.urls-and-tracking-parameters.write"}),
  "py1.utm-3@1": freezeTests({"test_example":"python.urls-and-tracking-parameters.write","test_complete":"python.urls-and-tracking-parameters.write","test_empty_value_is_missing":"python.urls-and-tracking-parameters.write","test_no_query":"python.urls-and-tracking-parameters.write"}),
  "py1.utm-4@1": freezeTests({"test_other_parameters_untouched":"python.urls-and-tracking-parameters.write","test_duplicates_removed":"python.urls-and-tracking-parameters.write","test_clean_url_unchanged":"python.urls-and-tracking-parameters.write","test_new_data":"python.urls-and-tracking-parameters.write"}),
  "py1.utm-5@1": freezeTests({"test_statuses":"python.csv-and-json-stdlib.write","test_file":"python.csv-and-json-stdlib.write","test_no_url_column":"python.data-validation.write","test_new_file":"python.csv-and-json-stdlib.write"}),
  "py1.utm-6@1": freezeTests({"test_runs_and_reports":"python.functions.write","test_missing_file":"python.exception-handling.write"}),
  "py2.traceback@1": freezeTests({"q_line":"python.reading-tracebacks.read","q_type":"python.reading-tracebacks.read","q_cause":"python.reading-tracebacks.debug"}),
  "py2.repair-syntax@1": freezeTests({"test_runs_and_prints":"python.reading-tracebacks.debug","test_total_once":"python.reading-tracebacks.debug"}),
  "py2.parse-amount@1": freezeTests({"test_formats":"python.data-validation.write","test_refuses":"python.exception-handling.write","test_new_data":"python.data-validation.write"}),
  "py2.missing-keys@1": freezeTests({"test_missing_key":"python.dictionaries.debug","test_empty":"python.lists.debug","test_first_of_equals":"python.testing-with-pytest.debug"}),
  "py2.validate-row@1": freezeTests({"test_good_row":"python.data-validation.write","test_example":"python.data-validation.write","test_missing":"python.data-validation.write","test_conversions":"python.data-validation.write","test_new_data":"python.data-validation.write"}),
  "py2.handle-errors@1": freezeTests({"test_cpa_raises":"python.exception-handling.write","test_report_keeps_going":"python.exception-handling.write","test_new_data":"python.exception-handling.write"}),
  "py2.ai-explain@1": freezeTests({"q_output":"python.reviewing-generated-code.read","q_cause":"python.reviewing-generated-code.debug","q_fix":"python.reviewing-generated-code.debug"}),
  "py2.ai-fix@1": freezeTests({"test_case_and_spaces":"python.string-methods.debug","test_independent_calls":"python.reviewing-generated-code.debug","test_new_data":"python.reviewing-generated-code.debug"}),
  "py2.tests-cpa@1": freezeTests({"test_you_wrote_tests":"python.testing-with-pytest.test","test_pass_on_correct_code":"python.testing-with-pytest.test","test_catch_no_zero_guard":"python.testing-with-pytest.test","test_catch_rounding":"python.testing-with-pytest.test","test_catch_inverted":"python.testing-with-pytest.test"}),
  "py2.tests-utm@1": freezeTests({"test_you_wrote_tests":"python.testing-with-pytest.test","test_pass_on_correct_code":"python.testing-with-pytest.test","test_catch_no_lower":"python.testing-with-pytest.test","test_catch_no_collapse":"python.testing-with-pytest.test","test_catch_no_trim":"python.testing-with-pytest.test","test_catch_edges":"python.testing-with-pytest.test"}),
  "py2.regression@1": freezeTests({"test_old_behaviour":"python.testing-with-pytest.debug","test_learning":"python.conditionals.write","test_no_spend_first":"python.conditionals.write","test_old_behaviour_new_data":"python.testing-with-pytest.debug"}),
  "py2.utm-aliases@1": freezeTests({"test_aliases":"python.dictionaries.write","test_only_utm_source":"python.urls-and-tracking-parameters.write","test_earlier_rules_still_hold":"python.testing-with-pytest.debug"}),
  "py2.weekly-crash@1": freezeTests({"test_good_week":"python.dictionaries.debug","test_empty_week":"python.lists.debug","test_ties_unchanged":"python.lists.debug"}),
  "py2.email-dedup@1": freezeTests({"test_real_duplicates":"python.string-methods.debug","test_different_people_stay_different":"python.string-methods.debug","test_new_list":"python.string-methods.debug"}),
  "py2.traceback-chain@1": freezeTests({"q_where":"python.reading-tracebacks.read","q_what":"python.reading-tracebacks.read","q_cause":"python.reading-tracebacks.read"}),
  "py2.ai-sort@1": freezeTests({"q_print":"python.reviewing-generated-code.read","q_side":"python.reviewing-generated-code.read","q_fix":"python.reviewing-generated-code.debug"}),
  "py3.profile@1": freezeTests({"test_rows_and_empty_cells":"python.data-validation.write","test_channel_spellings":"python.data-validation.write","test_new_file":"python.data-validation.write"}),
  "py3.channel-kpis@1": freezeTests({"test_channels":"python.data-validation.write","test_search_and_social":"python.data-validation.write","test_all_channels":"python.dictionaries.write","test_order_does_not_matter":"python.dictionaries.write"}),
  "py3.pd-load@1": freezeTests({"test_text_kept_as_written":"python.pandas-reading-data.write","test_profile":"python.pandas-reading-data.write","test_other_export":"python.data-validation.write"}),
  "py3.pd-clean@1": freezeTests({"test_report":"python.pandas-cleaning.write","test_kept_and_anomalies":"python.data-validation.write","test_other_export":"python.pandas-cleaning.write"}),
  "py3.pd-kpis@1": freezeTests({"test_reference_figures":"python.pandas-aggregating.write","test_ratios_of_totals":"python.pandas-aggregating.write","test_other_export":"python.pandas-aggregating.write"}),
  "py3.pd-chart@1": freezeTests({"test_bars_are_the_cpa":"python.charts-with-matplotlib.write","test_axis_from_zero":"python.charts-with-matplotlib.write","test_title_and_unit":"python.charts-with-matplotlib.write"}),
  "py3.pd-read-results@1": freezeTests({"q_mean_ratios":"python.pandas-aggregating.interpret","q_display":"python.pandas-aggregating.interpret","q_excluded":"python.data-validation.interpret","q_axis":"python.charts-with-matplotlib.interpret"}),
  "py3.pd-monthly@1": freezeTests({"test_read":"python.pandas-reading-data.write","test_months":"python.pandas-aggregating.write","test_other_extract":"python.pandas-cleaning.write"}),
  "py4.describe@1": freezeTests({"test_centre_and_quartiles":"python.descriptive-statistics-in-python.write","test_sample_and_population_variance":"python.descriptive-statistics-in-python.write","test_new_sample":"python.descriptive-statistics-in-python.write"}),
  "py4.mean-interval@1": freezeTests({"test_channels":"python.descriptive-statistics-in-python.write","test_small_sample_uses_t":"python.statistical-tests-in-python.write","test_other_level":"python.statistical-tests-in-python.write"}),
  "py4.ab-test@1": freezeTests({"test_newcombe_paper":"python.statistical-tests-in-python.write","test_summit_dossier":"python.statistical-tests-in-python.write","test_new_counts":"python.statistical-tests-in-python.write"}),
  "py4.srm@1": freezeTests({"test_counts":"python.data-validation.write","test_banner_is_not_readable":"python.statistical-tests-in-python.write","test_other_split":"python.statistical-tests-in-python.write"}),
  "py4.power@1": freezeTests({"test_finance_lab_figure":"python.statistical-tests-in-python.write","test_other_effects":"python.statistical-tests-in-python.write","test_simulation":"python.reproducible-analysis.write"}),
  "py4.bootstrap@1": freezeTests({"test_reproducible":"python.reproducible-analysis.write","test_median_interval":"python.descriptive-statistics-in-python.write","test_mean_matches_t":"python.descriptive-statistics-in-python.write"}),
  "py4.paired@1": freezeTests({"test_evaluation":"python.statistical-tests-in-python.write","test_other_evaluation":"python.statistical-tests-in-python.write"}),
  "py4.welch@1": freezeTests({"test_social_vs_email":"python.statistical-tests-in-python.write","test_other_groups":"python.statistical-tests-in-python.write"}),
  "py4.regression@1": freezeTests({"test_search":"python.descriptive-statistics-in-python.write","test_new_points":"python.statistical-tests-in-python.write"}),
  "py4.interval-chart@1": freezeTests({"test_points_and_intervals":"python.statistical-tests-in-python.write","test_zero_and_labels":"python.charts-with-matplotlib.write"}),
  "py4.read-stats@1": freezeTests({"q_var":"python.descriptive-statistics-in-python.interpret","q_se":"python.descriptive-statistics-in-python.interpret","q_e1":"python.statistical-tests-in-python.interpret","q_banner":"python.statistical-tests-in-python.interpret","q_channels":"python.statistical-tests-in-python.interpret","q_weeks":"python.statistical-tests-in-python.interpret","q_paired":"python.statistical-tests-in-python.interpret","q_boot":"python.descriptive-statistics-in-python.interpret"}),
  "py5.parse-dates@1": freezeTests({"test_accepted_formats":"python.dates-and-times.write","test_refused":"python.data-validation.write","test_random_dates":"python.dates-and-times.write"}),
  "py5.periods@1": freezeTests({"test_monday_report":"python.dates-and-times.write","test_midweek_uses_last_complete_week":"python.dates-and-times.write","test_any_day":"python.dates-and-times.write"}),
  "py5.paris-days@1": freezeTests({"test_paris_days":"python.time-series-in-pandas.write","test_not_utc_days":"python.dates-and-times.write","test_other_payments":"python.dates-and-times.write","test_dst_day":"python.dates-and-times.write"}),
  "py5.weekly@1": freezeTests({"test_weeks":"python.time-series-in-pandas.write","test_outage_week":"python.time-series-in-pandas.write","test_other_gaps":"python.time-series-in-pandas.write"}),
  "py5.rolling-wow@1": freezeTests({"test_rolling_respects_gaps":"python.time-series-in-pandas.write","test_wow":"python.time-series-in-pandas.write","test_other_end_date":"python.time-series-in-pandas.write","test_other_export":"python.data-validation.write"}),
  "py5.missing-zero@1": freezeTests({"test_outage_week":"python.time-series-in-pandas.debug","test_christmas_zero_kept":"python.data-validation.write","test_every_week":"python.time-series-in-pandas.debug"}),
  "py5.forecast@1": freezeTests({"test_errors":"python.time-series-in-pandas.write","test_no_leakage":"python.reproducible-analysis.write","test_mae":"python.time-series-in-pandas.write"}),
  "py5.logging@1": freezeTests({"test_french_export":"python.debugging-and-logging.write","test_german_export":"python.debugging-and-logging.write","test_generated_export":"python.debugging-and-logging.write","test_missing_file":"python.exception-handling.write"}),
  "py5.read-time@1": freezeTests({"q_mtd":"python.time-series-in-pandas.interpret","q_outage":"python.time-series-in-pandas.interpret","q_bf":"python.time-series-in-pandas.interpret","q_leak":"python.time-series-in-pandas.interpret","q_tz":"python.dates-and-times.interpret","q_cron":"python.automation-and-scheduling.interpret","q_ttest":"python.time-series-in-pandas.interpret"}),
  "py5.log-validation@1": freezeTests({"test_example":"python.data-validation.write","test_empty":"python.debugging-and-logging.write","test_generated_rows":"python.debugging-and-logging.write"}),
  "py5.fix-monthly@1": freezeTests({"test_rate_from_totals":"python.pandas-aggregating.write","test_complete_months":"python.time-series-in-pandas.debug"}),
  "py5.review-dashboard@1": freezeTests({"q_axis":"python.charts-with-matplotlib.interpret","q_excluded":"python.data-validation.interpret","q_ctr":"python.pandas-aggregating.interpret","q_sig":"python.statistical-tests-in-python.interpret","q_se":"python.descriptive-statistics-in-python.interpret","q_week":"python.time-series-in-pandas.interpret","q_day":"python.dates-and-times.interpret","q_auto":"python.automation-and-scheduling.interpret"}),
  "py5.periods@2": freezeTests({"test_monday_report":"python.dates-and-times.write","test_midweek_uses_last_complete_week":"python.dates-and-times.write","test_first_day_has_no_month_to_date":"python.dates-and-times.write","test_leap_year_first_march":"python.dates-and-times.write","test_month_boundaries_and_year_change":"python.dates-and-times.write","test_any_day":"python.dates-and-times.write"}),
  "py4.ab-test@2": freezeTests({"test_newcombe_paper":"python.statistical-tests-in-python.write","test_summit_dossier":"python.statistical-tests-in-python.write","test_new_counts":"python.statistical-tests-in-python.write","test_zero_conversions":"python.statistical-tests-in-python.write","test_all_converted":"python.statistical-tests-in-python.write","test_zero_control_and_mixed_extremes":"python.statistical-tests-in-python.write","test_invalid_samples":"python.statistical-tests-in-python.write"}),
  "py6.normalize-url@1": freezeTests({"test_examples":"python.urls-and-tracking-parameters.write","test_encoding":"python.urls-and-tracking-parameters.write","test_invalid":"python.data-validation.write","test_random_urls":"python.urls-and-tracking-parameters.write"}),
  "py6.link-map@1": freezeTests({"test_examples":"python.web-scraping.write","test_ignores_scripts_and_non_anchor_attributes":"python.web-scraping.write","test_base_path_and_skipped_count":"python.web-scraping.write","test_random_links":"python.web-scraping.write"}),
  "py6.seo-page@1": freezeTests({"test_examples":"python.seo-technical-audit.write","test_missing_and_duplicates":"python.data-validation.write","test_ignores_script_style_template_and_comments":"python.web-scraping.write","test_random_pages":"python.seo-technical-audit.write"}),
  "py6.seo-duplicates@1": freezeTests({"test_titles_and_descriptions_ignore_missing":"python.data-validation.write","test_near_duplicate_content_and_short_pages":"python.seo-technical-audit.interpret","test_threshold_boundary_and_transitive_groups":"python.seo-technical-audit.write","test_random_findings":"python.seo-technical-audit.write"}),
  "py6.http-status@1": freezeTests({"test_success_json_and_no_content":"python.http-requests.write","test_invalid_success_and_status":"python.data-validation.write","test_classification_and_retryable":"python.http-requests.interpret","test_random_responses":"python.http-requests.write"}),
  "py6.pagination@1": freezeTests({"test_three_pages_in_order":"python.http-requests.write","test_single_page_and_empty":"python.http-requests.write","test_repeated_cursor_and_max_pages":"python.http-requests.interpret","test_invalid_page_shapes":"python.data-validation.write","test_random_pagination":"python.http-requests.write"}),
  "py6.retry@1": freezeTests({"test_retries_transient_and_times_out_then_succeeds":"python.http-requests.write","test_retry_after_and_cap":"python.http-requests.write","test_non_retryable_returned_once_and_exhaustion":"python.http-requests.interpret","test_errors_never_leak_secrets":"python.web-apis-and-secrets.write","test_random_sequences":"python.http-requests.write"}),
  "py6.api-key@1": freezeTests({"test_auth_headers_and_missing_values":"python.exception-handling.write","test_redaction":"python.web-apis-and-secrets.interpret","test_no_output_or_secret_leak":"python.web-apis-and-secrets.write","test_random_tokens":"python.web-apis-and-secrets.write"}),
  "py6.sql-schema@1": freezeTests({"test_tables_columns_primary_keys_and_index":"python.sql-from-python.write","test_foreign_key_orphans_and_cascade":"python.sql-from-python.write","test_checks_nullable_conversions_and_duplicate_key":"python.data-validation.write","test_rerun_keeps_rows":"python.sql-from-python.write","test_random_valid_rows_and_index_day":"python.sql-from-python.write"}),
  "py6.sql-queries@1": freezeTests({"test_channel_kpis_and_threshold":"python.sql-from-python.write","test_null_and_left_join_semantics":"python.data-validation.write","test_campaign_days_order_and_null":"python.sql-from-python.write","test_parameterised_no_injection":"python.sql-from-python.interpret","test_random_rows":"python.sql-from-python.write"}),
  "py6.transform@1": freezeTests({"test_valid_examples_and_missing_values":"python.data-engineering-pipelines.write","test_rejects_each_problem":"python.data-validation.write","test_duplicates_first_valid_wins":"python.data-engineering-pipelines.write","test_random_valid_records":"python.data-engineering-pipelines.write"}),
  "py6.load-sqlite@1": freezeTests({"test_initial_load_and_schema":"python.data-engineering-pipelines.write","test_idempotent_rerun_and_update":"python.data-engineering-pipelines.write","test_invalid_rolls_back_all":"python.exception-handling.write","test_null_vs_zero_discount_stored_distinctly":"python.data-engineering-pipelines.write","test_random_upserts":"python.data-engineering-pipelines.write"}),
  "py6.export@1": freezeTests({"test_writes_sorted_csv_and_json":"python.data-engineering-pipelines.write","test_deterministic_and_empty":"python.reproducible-analysis.write","test_missing_discount_defaults_none":"python.data-validation.write","test_quoting_and_invalid_rows":"python.data-engineering-pipelines.write","test_random_rows_shuffled":"python.data-engineering-pipelines.write"}),
  "py6.load-sqlite@2": freezeTests({"test_initial_load_and_schema":"python.data-engineering-pipelines.write","test_idempotent_rerun_and_update":"python.data-engineering-pipelines.interpret","test_invalid_rolls_back_all":"python.exception-handling.write","test_null_vs_zero_discount_stored_distinctly":"python.data-engineering-pipelines.write","test_random_upserts":"python.data-engineering-pipelines.write"}),
  "py6.read-api@1": freezeTests({"q_status":"python.http-requests.interpret","q_pagination":"python.http-requests.interpret","q_secret":"python.web-apis-and-secrets.interpret","q_parse":"python.web-scraping.interpret","q_seo_status":"python.seo-technical-audit.interpret","q_seo_limit":"python.seo-technical-audit.interpret"}),
  "py6.read-data@1": freezeTests({"q_saved":"python.web-scraping.interpret","q_join":"python.sql-from-python.interpret","q_null":"python.sql-from-python.interpret","q_injection":"python.sql-from-python.interpret","q_idempotent":"python.data-engineering-pipelines.interpret","q_export":"python.data-engineering-pipelines.interpret","q_quality":"python.data-engineering-pipelines.interpret"}),
});

export const referenceKey = (exerciseId, version) => `${exerciseId}@${version}`;
export const isReferenceKey = (value) =>
  typeof value === "string" && /^[A-Za-z0-9._:-]{1,80}@[1-9][0-9]{0,3}$/.test(value);
const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

export function referentialFor(exerciseId, version, referentials = REFERENTIALS) {
  const key = referenceKey(exerciseId, version);
  return has(referentials, key) ? referentials[key] : null;
}

export function resolveReference(attempt, referentials = REFERENTIALS) {
  const expected = referenceKey(attempt.exerciseId, attempt.version);
  if (attempt.evaluationRef !== undefined) {
    if (!isReferenceKey(attempt.evaluationRef)) return { error: "invalid-reference", key: String(attempt.evaluationRef) };
    if (attempt.evaluationRef !== expected) return { error: "mismatched-reference", key: String(attempt.evaluationRef) };
    if (!has(referentials, attempt.evaluationRef)) return { error: "unknown-reference", key: attempt.evaluationRef };
    return { key: attempt.evaluationRef, tests: referentials[attempt.evaluationRef], source: "declared" };
  }
  if (!has(referentials, expected)) return { error: "unknown-reference", key: expected };
  return { key: expected, tests: referentials[expected], source: "legacy-version" };
}
