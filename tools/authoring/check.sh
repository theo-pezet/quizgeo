#!/bin/bash
# check.sh : types, contenu, reste des tests (couverture) et site web, en parallèle ; échoue si l'un échoue
O=dist/check; mkdir -p $O
npx tsc --noEmit > $O/tsc.log 2>&1 & a=$!
npx jest src/content --coverage=false --silent --maxWorkers=3 > $O/contenu.log 2>&1 & b=$!
npx jest --coverage --silent --maxWorkers=3 --testPathIgnorePatterns src/content > $O/reste.log 2>&1 & c=$!
npx expo export -p web --output-dir dist/web > $O/web.log 2>&1 & d=$!
R=0
for x in "types $a" "contenu $b" "reste $c" "web $d"; do set -- $x; wait $2; s=$?; echo "$1 $s"; [ $s = 0 ] || R=1; done
grep -hE "●|^    \+ |^Tests:|threshold|All files" $O/contenu.log $O/reste.log | cut -c1-200 | sort -u | head -60; head -5 $O/tsc.log
exit $R
