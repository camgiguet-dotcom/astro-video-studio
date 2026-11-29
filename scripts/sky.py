"""Le ciel du jour, calculé (formules astronomiques simplifiées, précision ~1°, aucune dépendance).

Usage : python3 scripts/sky.py [YYYY-MM-DD]
Donne : signe du Soleil, signe(s) de la Lune dans la journée (avec heure d'entrée UTC), phase de Lune,
prochaines nouvelle / pleine Lune. L'horoscope du jour ne doit citer QUE ces événements (jamais en inventer).
"""
import math, sys
from datetime import datetime, timedelta, timezone

SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']
rad = math.radians


def jd(dt):
    return dt.timestamp() / 86400.0 + 2440587.5


def sun_lon(dt):
    d = jd(dt) - 2451545.0
    g = rad(357.529 + 0.98560028 * d)
    q = 280.459 + 0.98564736 * d
    return (q + 1.915 * math.sin(g) + 0.020 * math.sin(2 * g)) % 360


def moon_lon(dt):
    d = jd(dt) - 2451545.0
    L = 218.316 + 13.176396 * d
    M = rad(134.963 + 13.064993 * d)
    D = rad(297.850 + 12.190749 * d)
    Ms = rad(357.529 + 0.98560028 * d)
    F = rad(93.272 + 13.229350 * d)
    lon = L + 6.289 * math.sin(M) + 1.274 * math.sin(2 * D - M) + 0.658 * math.sin(2 * D) \
        + 0.214 * math.sin(2 * M) - 0.186 * math.sin(Ms) - 0.114 * math.sin(2 * F)
    return lon % 360


def sign(lon):
    return SIGNS[int(lon // 30)]


def phase(dt):
    e = (moon_lon(dt) - sun_lon(dt)) % 360
    names = [(22.5, 'New Moon'), (67.5, 'Waxing Crescent'), (112.5, 'First Quarter'), (157.5, 'Waxing Gibbous'),
             (202.5, 'Full Moon'), (247.5, 'Waning Gibbous'), (292.5, 'Last Quarter'), (337.5, 'Waning Crescent'), (360, 'New Moon')]
    return e, next(n for lim, n in names if e < lim)


day = datetime.strptime(sys.argv[1], '%Y-%m-%d') if len(sys.argv) > 1 else datetime.now(timezone.utc).replace(tzinfo=None)
start = datetime(day.year, day.month, day.day, tzinfo=timezone.utc)
print(f"DATE: {start:%A, %B %d, %Y}")
print(f"SUN: in {sign(sun_lon(start + timedelta(hours=12)))}")
prev = sign(moon_lon(start))
print(f"MOON at 00:00 UTC: in {prev}")
for h in range(1, 25 * 4):
    t = start + timedelta(minutes=15 * h)
    s = sign(moon_lon(t))
    if s != prev and t < start + timedelta(days=1):
        print(f"MOON ENTERS {s} at ~{t:%H:%M} UTC")
    prev = s
e, ph = phase(start + timedelta(hours=12))
print(f"MOON PHASE: {ph} ({e:.0f} deg from the Sun)")
# prochaines lunaisons (7 jours)
last = phase(start)[0]
for h in range(1, 24 * 8):
    t = start + timedelta(hours=h)
    e2 = phase(t)[0]
    if last > 300 and e2 < 60:
        print(f"NEW MOON in {sign(moon_lon(t))} on {t:%A %B %d}")
    if last < 180 <= e2:
        print(f"FULL MOON in {sign(moon_lon(t))} on {t:%A %B %d}")
    last = e2
