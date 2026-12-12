---
slug: "dvr"
platform: "Website"
category: "Tools"
project: "creative-tools"
format: "tool"
entryType: "Tool"
title: "dvr for DaVinci Resolve"
dek: "A CLI, Python library, and MCP server for automating DaVinci Resolve."
date: "2026-04-25"
href: "https://github.com/mhadifilms/dvr"
image: "/publishing/media/72a820f3-8ffd-23a0-cd8e-4b37aa782857.webp"
summary: "I built dvr so editors can automate repetitive work in DaVinci Resolve, from setting up timelines to queuing renders."
---

I once needed to make compound clips out of over 200 clips in a timeline. I can’t tell you how much time I’ve spent doing that by hand. That day I used a script.

What I wanted was a way to do that kind of thing without having to figure out the Resolve API every time.

With dvr you can run `dvr timeline inspect` in a terminal to see every track in your timeline. You can use Python to build a timeline from a folder of footage, or connect an AI assistant to Resolve through the MCP server.

[Read the docs](https://mhadifilms.github.io/dvr/)
