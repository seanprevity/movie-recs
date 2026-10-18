# Movie Recs

A full-stack film discovery and recommendation platform built on IMDb, TMDB, Wikidata and MovieLens data, designed for filtered browsing, typo-tolerant search and similar-film recommendations. The project focuses on multi-source data ingestion, vector embeddings and a weighted scoring model for recommendations.

---

## Overview

This application catalogues **10,000+ films**: IMDb's 10,000 most-voted feature films, plus the 20 highest-rated films in each of a set of non-English languages (Japanese, French, Spanish, German, Chinese, and others). It provides film and person pages with full cast and crew, filters for genre, decade, language, country, style, keyword and studio, and three tiers of recommendations for every film.

---

## Key Features

- **Multi-Source Film Dataset**
  - 10,000+ films with ratings, runtimes, synopses, posters and keywords
  - 200,000+ credits for storing Cast and crew for every film, with photos and filmographies
  - 96,000+ people stored for personal pages
  - Subgenres from Wikidata (neo-noir, heist, slasher and others)

- **Automated Data Pipeline**
  - Weekly update script that refreshes IMDb ratings and credits, adds new films, fetches Wikidata subgenres, re-embeds changed films and rebuilds recommendations
  - Cached TMDB and Wikidata responses, so weekly runs only request what is new
  - Each catalogue update written in a single PostgreSQL transaction, with upserts for new and changed records

- **Recommendation Model**
  - 384-dimension text embeddings (`BAAI/bge-small-en-v1.5`) built from each film's genres, tagline, synopsis and keywords, searched with pgvector
  - Candidates scored on theme, genre (rare genres and shared subgenres weigh more) and shared cast and crew, adjusted for era, language and country
  - Top 30 similar films stored per film, shown after the film's series and its director's other work
  - Optional filter to recommend only films made prior to the selected film

- **Search & Browsing**
  - Typo-tolerant search for films and people using trigram similarity and Levenshtein (Edit) distance
  - Filters for genre, decade, language, country, style, keyword and studio, held in the URL
  - "Underrated for their era" flag for films rated well above others from the same period with comparatively few votes

- **API & Testing**
  - Typed REST API with request and response validation shared between the frontend and backend
  - Read-only database role with RLS and a query timeout
  - Per-route rate limiting
  - Integration test suite run in GitHub Actions on every push and pull request

---

## Tech Stack

**Frontend**

- Next.js 16
- React 19

**Backend**

- Node.js
- Fastify

**Database**

- PostgreSQL (Supabase)

**Data Pipeline**

- Python
- sentence-transformers

**Technologies**

- TypeScript
- TanStack Query
- Zod (schemas shared across a pnpm monorepo)
- postgres.js
- pgvector, pg_trgm and fuzzystrmatch
- Vitest
- GitHub Actions
- IMDb datasets, TMDB API, Wikidata and MovieLens

---

## Data Sources

This product uses the TMDB API but is not endorsed or certified by TMDB.

Information courtesy of IMDb (https://www.imdb.com). Used with permission.

---

## Author

**Sean Previty**
MS Computer Science, University of Central Florida
GitHub: [https://github.com/seanprevity](https://github.com/seanprevity)
LinkedIn: [https://www.linkedin.com/in/sean-previty-64439b2b9/](https://www.linkedin.com/in/sean-previty-64439b2b9/)
