---
layout: resume
title: Book - Hospitality Operations & Channel Hub
description: Architecture overview of Book, a multi-tenant FastAPI and SQLite (WAL) hospitality operations and OTA channel synchronization platform by Aron Strandberg.
permalink: /projects/book/
back_url: /resume/
back_label: Back to Resume
---

# Book

Hospitality Operations &amp; Multi-Tenant Channel Hub

## Overview

Back-office hotel and cabin operations platform designed to support properties ranging from small 2–20 unit sites to mid-sized 100+ room hotels. Combines reception desk workflows, walk-in booking management, housekeeping dispatch, and external OTA channel synchronization into a single lightweight application with zero external database or queue dependencies.

## Architecture Highlights

- **Strict Multi-Tenant Isolation:** Subdomain-pinned tenant routing (`<slug>.<domain>`) with token-scoped role URLs (Host Desk, Admin, Shared and Direct Housekeeping Staff) and apex-only platform onboarding (`/onboard`).
- **Atomic Concurrency &amp; Storage:** SQLite in WAL mode with single-writer `BEGIN IMMEDIATE` transactions and `booking_lock` preventing double-bookings and partial provisioning writes, paired with HMAC-signed local photo uploads.
- **Real-Time Front Desk &amp; Housekeeping:** Server-Sent Events (SSE) push room status, check-ins, and housekeeping updates live to reception and mobile staff checklists (supporting five staff languages: `sv`, `en`, `pl`, `es`, `th`).
- **OTA &amp; Calendar Sync:** Channex / Booking.com API integration with Fernet-encrypted credentials at rest (`enc:v1:`), automated 5-minute pull cycles, unmapped-reservation quarantine, and per-room inbound/outbound `.ics` iCal feeds.
- **On-Site Hotel Onboarding Wizard:** 5-step resumable provisioning flow supporting bulk floor/room generation (100+ rooms in a single atomic transaction), maintenance blocks, add-on staff badges, and handover verification.
- **Verification:** 580+ automated tests spanning unit tests, multi-tenant isolation checks, adversarial security hardening, and Playwright desktop/mobile E2E suites.

## Tech Stack

Python, FastAPI, Uvicorn, Jinja2, SQLite (WAL), Tabler UI, Server-Sent Events (SSE), Fernet (`cryptography`), Pytest, Playwright.

<div class="project-cta">
  <p><strong>Private Repository</strong> (<span class="badge-private">bugmana/book</span>)</p>
  <p>The source code is kept private. An architecture walkthrough or live demo is available on request.</p>
  <p class="no-print"><a href="mailto:aron@strandberg.dev?subject=Book%20project%20walkthrough">Request walkthrough via email</a> &middot; <a href="/resume/">Back to Resume</a></p>
</div>
