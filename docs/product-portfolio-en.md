# Lavrentiy Yampurov · Product & Implementation

I build internal tools from business requirements, taking them from workflow design to implementation and handover. This portfolio features two internal products in use and one interactive prototype with synthetic data.

[Russian version](product-portfolio.md) · [All projects](../README.md) · [Telegram](https://t.me/Lavr02)

## 1. Strategy Assistant

**Problem.** Business users needed to choose the right strategy document and get a clear structure based on the company's methodology.

**Contribution.** I translated the methodology into six decision paths and independently built the application. Users can review earlier answers, recalculate a recommendation and download guidance. A business analyst intern also participated in the project.

**Product decision.** Explicit rules let users trace their recommendation to their answers and give the team clear scenarios to verify when guidance changes.

**Outcome.** Presented to management, handed over and in use. For the next iteration, I would track recommendation completion and route revisions. [Screenshot and technical description](03-strategy-assistant.md)

## 2. Strategy Research Pipeline

**Problem.** The strategy function needed one workflow for market research, strategic options and management communications, with expert review between stages.

**Contribution.** I implemented the client's methodology in software. The platform supports three roles, 20 workflows, transfer of approved context, feedback and linked versions. The client supplied the role structure; a business analyst intern also participated.

**Product decision.** Review happens between stages. An expert can return a version with comments; approved work becomes input for the next role.

**Outcome.** Presented, handed over and in use. Time to approval and iterations per deliverable would be useful impact measures. [Screenshot and technical description](02-strategy-pipeline.md)

## 3. Request Intake

**Hypothesis.** Validating fields on receipt and giving reviewers only exceptions can reduce time to a verified record.

**Contribution.** I scoped and built a prototype covering one request type, four fields, automatic checks, human approval and webhook retries. The repo includes the API contract, SQL and acceptance checks.

**Evidence.** All 32 synthetic cases were routed as expected. Twenty-four required review in this deliberately exception-heavy dataset. A real pilot is needed to measure operational impact. [Interactive demo](https://lavrentiy123.github.io/portfolio/intake-review/) · [Product case](https://lavrentiy123.github.io/portfolio/intake-review/case.html) · [Technical case](../projects/request-intake/README.md)
