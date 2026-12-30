@echo off
cd /d "%~dp0build"
start "" http://localhost:5196/
node serve.mjs 5196
