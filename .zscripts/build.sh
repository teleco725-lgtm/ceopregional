#!/bin/bash
cd /home/z/my-project
export PATH="$PWD/node_modules/.bin:$PATH"
prisma generate
next build
