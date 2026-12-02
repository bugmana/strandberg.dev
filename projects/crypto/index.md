---
layout: resume
title: Crypto - Minimal Daily Paper-Trading Engine
description: Architecture overview of Crypto, a zero-dependency Python daily spot paper-trading engine for Bybit public market data by Aron Strandberg.
permalink: /projects/crypto/
back_url: /resume/
back_label: Back to Resume
---

# Crypto

Minimal Daily Spot Paper-Trading Engine

## Overview

Barebones forward paper-trading engine running independent $500 spot accounts on Bybit public market data, evaluated once per day at 06:00 UTC after the daily candle close, built with zero external dependencies (Python 3 standard library only).

## Strategy Design

- **BTC Trend (`btc`):** Holds BTC when BTC's daily close is above its 50-day simple moving average; otherwise holds cash.
- **Moonshot Breakout (`moon`):** Allocates fixed $50 slices (up to 10 concurrent positions) into liquid Bybit USDT spot pairs (&ge; $2M 24h turnover, excluding stablecoins and leveraged tokens) closing at a 60-day high, exiting on a close below the 20-day low. New entries are gated behind the BTC 50-day trend regime.
- **Benchmark (`hodl`):** Tracks a $500 day-one BTC buy-and-hold baseline for direct comparison.
- **Realistic Friction:** Applies 0.20% per-side execution friction (0.10% taker fee + 0.10% slippage) on every fill.

## Engineering &amp; Evolution

- **Zero-Dependency Portability:** Built solely on the Python 3 standard library (`urllib`, `json`, `statistics`, `pathlib`) with retry backoff, per-UTC-day idempotency, and atomic file replacement (`os.replace`) for state (`state.json`) and static HTML dashboard generation.
- **Iterative Simplification:** Evolved from an earlier multi-sleeve quantitative backtesting and hourly daemon engine (preserved at git tag `archive-v2`) into a clean, auditable single-file daily system.

## Tech Stack

Python 3 (standard library only), Bybit Public Spot API, JSON Ledger, Static HTML Reporting, systemd timers.

<div class="project-cta">
  <p><strong>Private Repository</strong> (<span class="badge-private">bugmana/crypto</span>)</p>
  <p>The source code is kept private. An architecture walkthrough or strategy overview is available on request.</p>
  <p class="no-print"><a href="mailto:aron@strandberg.dev?subject=Crypto%20project%20walkthrough">Request walkthrough via email</a> &middot; <a href="/resume/">Back to Resume</a></p>
</div>
