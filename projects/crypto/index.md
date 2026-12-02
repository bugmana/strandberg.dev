---
layout: resume
title: Crypto - Daily Paper-Trading Engine
description: Overview of Crypto, a Python daily spot paper-trading engine using Bybit public market data by Aron Strandberg.
permalink: /projects/crypto/
back_url: /resume/
back_label: Back to Resume
---

# Crypto

Daily Spot Paper-Trading Engine

## Summary

A single-script Python paper-trading engine running on Bybit public spot data once per day at 06:00 UTC, built using only the Python standard library.

## Key Details

- **BTC Trend:** Holds BTC when the daily close is above its 50-day average; otherwise holds cash.
- **Breakout:** Allocates fixed slices to liquid USDT pairs closing at a 60-day high and exits below the 20-day low, gated by the BTC trend filter.
- **Accounting:** Tracks both sleeves against a BTC buy-and-hold benchmark with 0.20% per-side fee and slippage modeling.
- **Operations:** Idempotent daily runs with atomic JSON state updates and static HTML reporting.

## Stack

Python 3 (stdlib only), Bybit Public API, JSON, systemd timers.

<div class="project-cta">
  <p><strong>Private repository</strong> (<span class="badge-private">bugmana/crypto</span>) &middot; Code walkthrough available on request.</p>
  <p class="no-print"><a href="mailto:aron@strandberg.dev?subject=Crypto%20project">aron@strandberg.dev</a> &middot; <a href="/resume/">Back to Resume</a></p>
</div>
