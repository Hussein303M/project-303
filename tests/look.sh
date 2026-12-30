# bash tests/look.sh desktop out.png height 8 13.5 ...   photographs moments and joins them
d=$1; o=$2; h=$3; shift 3; node tests/film.mjs $d "$@" && node tests/sheet.mjs $o $h $(for t in "$@"; do echo $d-$t; done)
