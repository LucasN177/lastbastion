"""Last Bastion: soldier `spearmen` (Speerkämpfer), bronze age. Player's spear fighter: linen tunic,
bronze crested helmet, long spear with bronze tip and a big round team-blue shield with bronze rim and
boss (enemy warrior: bronze armour, no blue). Step up from the stone-age `camp` club warrior."""
import math
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, ball, prism, part, empty, mat

lp.setup()

root = empty("root")
root.scale = (0.86, 0.86, 0.86)  # same scale as camp, keeps the shadow inside the canvas
hip = empty("hip", root, loc=(0, 0, 0.55))
legs = []
for k, y in enumerate((-0.15, 0.15)):
    leg = empty(f"leg{k}", hip, loc=(0, y, 0))
    part(f"shin{k}", mat("skin_dark"), lambda bm: box(bm, (0.2, 0.2, 0.5), M((0, 0, -0.5))), leg)
    part(f"foot{k}", mat("leather"), lambda bm: box(bm, (0.3, 0.22, 0.12), M((0.05, 0, -0.55))), leg)
    legs.append(leg)

body = empty("body", hip)
part("tunic", mat("linen"), lambda bm: cyl(bm, 0.42, 0.75, M((0, 0, -0.15)), r2=0.3, segs=7), body)
part("belt", mat("bronze_dark"), lambda bm: cyl(bm, 0.37, 0.09, M((0, 0, 0.12)), segs=7), body)
part("head", mat("skin"), lambda bm: ball(bm, 0.33, M((0.03, 0, 0.88))), body)
part("nose", mat("skin"), lambda bm: box(bm, (0.1, 0.08, 0.1), M((0.36, 0, 0.82))), body)
# bronze cap helmet with a cheek-guard rim and a tall crest
part("helm", mat("bronze", rough=0.45),
     lambda bm: ball(bm, 0.36, M((-0.02, 0, 0.98), scale=(1, 1, 0.8))), body)
part("rim", mat("bronze_dark"), lambda bm: cyl(bm, 0.37, 0.08, M((0.0, 0, 0.92)), segs=8), body)
part("crest", mat("crest", 0x7A2E1C), lambda bm: prism(bm, 0.46, 0.08, 0.2, M((-0.12, 0, 1.2))), body)

# spear arm on the near (-Y) side
arm = empty("arm", body, loc=(0, -0.33, 0.5))
part("uarm", mat("skin"), lambda bm: box(bm, (0.16, 0.16, 0.45), M((0, 0, -0.45))), arm)
spear = empty("spear", arm, loc=(0, -0.04, -0.4))
part("shaft", mat("wood_dark"), lambda bm: cyl(bm, 0.07, 2.0, M((0, 0, -0.25))), spear)
part("tip", mat("bronze", rough=0.45),
     lambda bm: cyl(bm, 0.14, 0.42, M((0, 0, 1.72)), r2=0, segs=4), spear)

# big round team-blue shield on the far arm, held in front of the chest
sarm = empty("sarm", body, loc=(0.05, 0.36, 0.45))
part("sarmm", mat("skin"), lambda bm: box(bm, (0.15, 0.15, 0.35), M((0, 0, -0.35))), sarm)
shield = empty("shield", sarm, loc=(0.42, -0.18, -0.3), rot=(0, math.pi / 2, -0.9))
part("shieldr", mat("bronze_dark"), lambda bm: cyl(bm, 0.46, 0.05, M((0, 0, -0.03)), segs=10), shield)
part("shieldf", mat("team"), lambda bm: cyl(bm, 0.39, 0.06, M((0, 0, 0)), segs=10), shield)
part("boss", mat("bronze", rough=0.45), lambda bm: ball(bm, 0.12, M((0, 0, 0.06), scale=(1, 1, 0.7))), shield)


def pose(state, i, n):
    t = i / n * math.tau
    for leg in legs:
        leg.rotation_euler.y = 0
    body.rotation_euler.y = 0.0
    hip.location.z = 0.55
    sarm.rotation_euler.y = -0.2
    spear.location = (0, -0.04, -0.4)
    if state == "idle":  # shield up, spear angled forward
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = -0.15, 0.15
        arm.rotation_euler.y = -0.5
        spear.rotation_euler.y = 0.85
    elif state == "walk":  # spear upright
        s = math.sin(t)
        legs[0].rotation_euler.y = 0.5 * s
        legs[1].rotation_euler.y = -0.5 * s
        hip.location.z = 0.55 - 0.04 * abs(math.cos(t))
        arm.rotation_euler.y = -0.35 - 0.12 * s
        spear.rotation_euler.y = 0.35 + 0.12 * s  # shaft stays upright while the arm swings
        sarm.rotation_euler.y = -0.2 + 0.12 * s
    else:  # fight: pull back, lunge, recover
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = -0.35, 0.35
        hip.location.z = 0.52
        arm.rotation_euler.y = (0.35, -1.0, -0.55)[i]
        spear.rotation_euler.y = (0.95, 2.3, 1.85)[i]
        body.rotation_euler.y = (-0.1, 0.22, 0.1)[i]
        a, d = spear.rotation_euler.y, 1.0  # grip further up the shaft: thrust stays inside the canvas
        spear.location = (-d * math.sin(a), -0.04, -0.4 - d * math.cos(a))


frames = lp.render("bronze", "soldier", "spearmen", {"idle": 1, "walk": 4, "fight": 3}, pose, radius=10)
lp.contact_sheet([("bronze", frames, lp.unit_canvas(10)[1])], lp.PREVIEW / "soldier" / "spearmen.png")
