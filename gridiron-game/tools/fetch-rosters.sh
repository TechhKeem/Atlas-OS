#!/usr/bin/env bash
# Saves today's full rosters and depth charts for the 32 city teams from ESPN's public feeds.
# Usage: fetch-rosters.sh <empty folder>
set -e; mkdir -p "$1"; cd "$1"
export B=https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams
get(){ curl -sf -m 25 --retry 3 "$B/$1/roster" -o "r$1.json" && curl -sf -m 25 --retry 3 "$B/$1/depthcharts" -o "d$1.json" || echo "FAILED team $1"; }
export -f get
seq 1 30 | cat - <(printf '33\n34\n') | xargs -P 4 -I{} bash -c 'get {}'
date -u +%Y-%m-%dT%H:%MZ > fetched.txt; echo "$(ls r*.json | wc -l) rosters, $(ls d*.json | wc -l) depth charts"
