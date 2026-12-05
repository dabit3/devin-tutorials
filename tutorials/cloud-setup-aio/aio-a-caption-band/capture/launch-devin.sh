#!/bin/bash
export GIT_CONFIG_GLOBAL=$HOME/aio/gitconfig-clean
nohup /Applications/Devin.app/Contents/MacOS/Devin --remote-debugging-port=9335 > $HOME/aio/devin.log 2>&1 < /dev/null &
