---
layout: resume
title: Book - Hospitality Operations Hub
description: Overview of Book, a multi-tenant FastAPI and SQLite hotel operations and channel-sync platform by Aron Strandberg.
permalink: /projects/book/
back_url: /resume/
back_label: Back to Resume
---

# Book

Multi-Tenant Hotel Operations &amp; Channel Hub

## Summary

A back-office web application for small cabins and mid-sized hotels covering reception desk workflows, walk-ins, housekeeping, and external channel sync without external database or queue services.

## Key Details

- **Multi-tenancy:** Subdomain-isolated properties with separate token links for reception, administration, and housekeeping staff.
- **Data &amp; concurrency:** SQLite (WAL) with single-writer transactions for bookings and onboarding, plus signed local photo uploads.
- **Channels &amp; updates:** Booking.com sync via Channex (encrypted API credentials), per-room iCal import/export, and live UI updates over SSE.
- **Onboarding:** Multi-step setup for rooms, pricing, add-ons, multilingual staff checklists, and channel mappings.

## Stack

Python, FastAPI, Jinja2, SQLite (WAL), SSE, Pytest, Playwright.

<div class="project-cta">
  <p><strong>Private repository</strong> (<span class="badge-private">bugmana/book</span>) &middot; Code walkthrough available on request.</p>
  <p class="no-print"><a href="mailto:aron@strandberg.dev?subject=Book%20project">aron@strandberg.dev</a> &middot; <a href="/resume/">Back to Resume</a></p>
</div>
