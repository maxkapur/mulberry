#!/usr/bin/env bash
 
set -ex

mkdir -p dist/resources/

npm exec -p typescript tsc
cp index.html main.css dist/
cp resources/* dist/resources/
