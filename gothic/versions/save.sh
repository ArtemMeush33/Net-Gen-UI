#!/bin/sh
# Keeps a frozen copy of the Cathedral as it was in a commit, only to look at.
# Run from the root of the repository: sh gothic/versions/save.sh <number> <commit>
# Then add the version to list in versions/menu.js.
set -e
to="gothic/versions/$1"
mkdir "$to"
git archive "$2" gothic/index.html gothic/src gothic/data | tar x -C "$to" --strip-components=1
# A copy does not open the page with the menu by itself, and it gets the version menu
sed -i -e '/location.replace("\.\.\/all\//d' -e '/versions\/menu.js/d' -e 's|</body>|<script type="module" src="../menu.js"></script>\n</body>|' "$to/index.html"
