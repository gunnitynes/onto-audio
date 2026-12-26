#!/usr/bin/env python3
"""Builds the store into docs/ (what GitHub Pages serves). Run: python3 build.py
All products, prices and texts are in this file; looks are in src/css, behaviour in src/js."""
import hashlib, html, json, pathlib, re, shutil
HERE = pathlib.Path(__file__).parent; SRC, OUT = HERE / "src", HERE / "docs"
PREVIEW = True      # the strip at the top and "noindex"
DOWNLOADS = "https://github.com/gunnitynes/onto-audio/releases/download/test-edition/"

P = {
 "spindle": dict(name="SPINDLE", what="Tape delay", price=5900, wide=(2792, 869), tall=(2792, 869),
  line="A tape delay with up to six heads and a motor that can answer to your playing.",
  intro="Drag the playback heads along the tape to set the echoes. Then decide how much your playing moves the machine: play harder and the tape can slow down, darken, drive harder or step back.",
  feats=[("heads", "Six heads, placed by hand", "Each head is a flag on the tape. Drag it sideways for time and up or down for level. Every head has its own pan, its own feedback, and can read the tape backwards."),
         ("capstan", "A motor with weight", "The tape speed runs through a flywheel. Give it mass and it takes seconds to settle after a chord. With PULL up, the echoes stretch, sink in pitch and darken as you dig in. With PULL off, pitch stays put.")],
  more=[("REGEN", "Feedback up to 110 %, for repeats that build."), ("GRADE", "From worn cassette to mastering deck."), ("WEAR, HISS, DROPOUT", "Tape faults, each fully off at zero."), ("SYNC and SNAP", "Heads lock to note values at your song's tempo."), ("HOLD", "Lifts the record head and keeps the loop."), ("WIPE", "Clears the tape, by hand or every few bars.")],
  loops=[("Felt piano", "felt3"), ("Thumb piano", "thumb2"), ("Electric piano", "rhodes")],
  takes=[("EMPTY STATION", 1, "felt3", "Felt piano on worn tape. One of the heads reads backwards."), ("SIX SMALL HEADS", 2, "thumb2", "Thumb piano across several heads at uneven distances."), ("THE MOTOR GIVES UP", 3, "rhodes", "Electric piano. The motor slows near the end and the echoes sink with it.")]),
 "springboard": dict(name="SPRINGBOARD", what="Spring reverb", price=4900, wide=(2792, 922), tall=(2792, 1132),
  line="A spring reverb built from the physics of a coiled wire, not from recordings of one.",
  intro="Sound travels down a modelled spring the way it does in a real tank: low notes arrive first, high ones chase them, and hard hits make the coils collide. That is where the drip and the crash come from.",
  feats=[("springs", "Springs you can see move", "Choose how many springs hang in the tank, how long they are and how unlike each other. Short ones chatter, long ones throw clear echoes. Press KICK to give the tank a knock."),
         ("tail", "A tail as long as you need", "Behind the springs sits a second, smoother reverb that lasts from half a second to a minute. HOLD keeps it ringing while you play on, and DISSOLVE lets it go gently.")],
  more=[("DRIP", "How strong the rising chirp is."), ("CRASH", "How easily the coils hit each other."), ("DRIVE", "The valve that pushes the springs."), ("FELT", "Damps the wire with felt."), ("BOARD", "Swaps the spring for a wooden soundboard."), ("STRIKE", "Sends only the attacks to the tank.")],
  loops=[("Guitar", "guitar"), ("Floor tom", "floor"), ("Felt piano", "felt2")],      # played live through the plugin
  takes=[("Surf At Night", 1, "guitar", "Guitar into three wet, dripping springs."), ("Heavy Coil", 2, "floor", "A floor tom hitting the tank hard enough to make the springs collide."), ("Piano On Wires", 3, "felt2", "Felt piano on long springs that stiffen when they are struck harder.")]),
 "switchboard": dict(name="SWITCHBOARD", what="Distortion", price=5900, wide=(2788, 1385), tall=(2792, 1492),
  line="Distortion with a separate amplifier for each of the 88 keys, so chords stay clear.",
  intro="Ordinary distortion turns full chords to mud, because the notes distort each other. SWITCHBOARD splits the sound into the 88 keys of a piano and drives each one alone. You get the grit without the blur.",
  feats=[("amps", "One amplifier per key", "In our own measurement on a C major chord, about 2 % of what SWITCHBOARD adds falls outside the notes being played. With one shared amplifier it was about 61 %. INTERMOD fades between the two, so you can hear it for yourself."),
         ("recipe", "Choose which harmonics to add", "Take all of them, only the odd ones, octaves, fifths, organ drawbars or prime numbers. Set how far up they reach and how bright they burn.")],
  more=[("CURVE", "Saturate, clip, fold or starve."), ("TOUCH", "Lets notes clean up as they fade."), ("HAMMER", "Brings back the front of each note."), ("SPLIT", "Different drive for left and right hand."), ("SCATTER", "Places the keys across the stereo field."), ("MIX", "Blends in the untouched sound.")],
  loops=[("Electric piano", "rhodes"), ("Felt piano", "felt2"), ("Guitar", "guitar2")],
  takes=[("Every Key Its Own Amp", 1, "rhodes", "Electric piano driven hard, yet the chords stay clear."), ("Church Of Valves", 2, "felt2", "Felt piano. Each key adds organ drawbar harmonics of its own."), ("Primes Only", 3, "guitar2", "Guitar with only prime-numbered harmonics, close to bells.")]),
 "seasick": dict(name="SEASICK", what="Wow and flutter", price=3900, wide=(2792, 826), tall=(2718, 1800),
  line="Fine pitch drift, wow and flutter, clean enough for a whole mix.",
  intro="From a movement you feel more than hear to a cassette left in the sun. Most of each dial's travel covers the range below a quarter tone, where the careful work happens.",
  feats=[("drift", "Drift that never repeats", "DRIFT wanders slowly and unevenly, like an old machine, and never goes further than the depth you set. FLUTTER adds the quicker shiver on top, measured in cents."),
         ("scenes", "Keep what should stay still", "Hold the bass, the top or the attacks in tune while the rest moves. Let loud playing calm the drift, or let it come home whenever you rest.")],
  more=[("BEND", "A pitch wheel that stays where you leave it."), ("STEREO", "Moves left and right together or apart."), ("MIX", "At 100 % none of the dry sound is left."), ("QUALITY", "The highest setting is for mixing: it adds 300 ms of latency, which your DAW compensates.")],
  loops=[("Electric piano", "rhodes2"), ("Felt piano", "felt3"), ("Guitar", "guitar")],
  takes=[("Sun On The Cassette", 1, "rhodes2", "Electric piano on a cassette left in the sun."), ("Late Bus Home", 2, "felt3", "Felt piano with slow, uneven wow."), ("Off The Shelf", 3, "guitar", "Guitar. The machine is pulled down by hand and let go.")]),
}
BUNDLE = dict(name="All four plugins", price=14900, of=list(P))
esc = html.escape
euro = lambda c: "€" + (str(c // 100) if c % 100 == 0 else f"{c/100:.2f}")

items = {k: dict(name=v["name"], what=v["what"], price=v["price"], line=v["line"], preset=v["takes"][0][0], wide=v["wide"], tall=v["tall"]) for k, v in P.items()}
items["all-four"] = BUNDLE

def ver(path): return hashlib.sha1((SRC / path).read_bytes()).hexdigest()[:8]
def buy(id, name, cls=""): return f'<button class="btn {cls}" data-add="{id}" data-label="Add to cart" data-name="{esc(name)}">Add to cart</button>'

# a press that comes before the page's code has arrived is kept, and carried out when it is there (js/product.js)
EARLY = """<script>addEventListener("click",e=>{const b=!window.ready&&e.target.closest(".rig .play,.live .open");if(b){window.early=b;b.classList.add("busy")}},true)</script>
<link rel="modulepreload" href="@js/playlive.js"><link rel="modulepreload" href="@js/live.js"><link rel="modulepreload" href="@js/listen.js"><link rel="modulepreload" href="@js/shop.js">
"""
def page(path, title, desc, body, script="", cls=""):
    depth = path.count("/"); R = "../" * depth or "./"
    def nav(href, label): return f'<a href="{R}{href}"' + (' aria-current="page"' if path == href else "") + f">{label}</a>"
    t = title if "Onto Audio" in title else f"{title} | Onto Audio"
    doc = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(t)}</title><meta name="description" content="{esc(desc)}">
{'<meta name="robots" content="noindex,nofollow">' if PREVIEW else ''}
<meta property="og:title" content="{esc(t)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:site_name" content="Onto Audio">
<meta name="theme-color" content="#202020"><link rel="icon" href="{R}img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="{R}fonts/albert.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{R}css/store.css?{ver('css/store.css')}">
</head><body class="{cls}">
<a class="skip" href="#main">Skip to content</a>
{'<p class="strip">Test store. You can go through a whole purchase; nothing is charged.</p>' if PREVIEW else ''}
<header class="top"><a class="logo" href="{R}" aria-label="Onto Audio, home"><img src="{R}img/mark.svg" alt="" width="40" height="40"><span>ONTO AUDIO</span></a>
<nav aria-label="Main"><a href="{R}#plugins">Plugins</a>{nav('licences/','Your licences')}{nav('support/','Support')}{nav('about/','About')}<a class="cartlink" href="{R}cart/">Cart<span data-count hidden></span></a></nav></header>
<main id="main">{body.replace('{{R}}', R)}</main>
<footer><div class="foot"><div><img src="{R}img/mark-a.svg" alt="" width="56" height="52"><p>Audio plugins you can try in the browser before you buy.</p></div>
<ul>{''.join(f'<li><a href="{R}plugins/{k}/">{v["name"]}</a></li>' for k, v in P.items())}</ul>
<ul><li><a href="{R}licences/">Your licences</a></li><li><a href="{R}activate/">Activate without internet</a></li><li><a href="{R}support/">Support</a></li><li><a href="{R}refund/">Refunds and withdrawal</a></li><li><a href="{R}about/">About</a></li></ul>
<ul><li><a href="{R}terms/">Terms and licence</a></li><li><a href="{R}privacy/">Privacy</a></li><li><a href="{R}company/">Company details</a></li></ul>
<label class="pick">Country for prices<select data-country id="footcountry"></select></label></div>
<p class="small">Mac and Audio Units are trademarks of Apple Inc. VST is a trademark of Steinberg Media Technologies GmbH.</p></footer>
<p id="say" class="sr" role="status"></p>
<script type="application/json" id="items">{json.dumps(items, ensure_ascii=False, separators=(',', ':'))}</script>
{EARLY.replace("@", R) if script == "product.js" else ""}<script type="module" src="{R}js/{script or 'shop.js'}"></script>
</body></html>"""
    f = OUT / path / "index.html"; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(doc)

def live(id):
    v = P[id]
    return f"""<div class="live" data-live="{id}" data-preset="{esc(v['takes'][0][0])}"><picture><source media="(pointer: coarse), (max-width: 820px)" srcset="{{{{R}}}}img/{id}-tall.webp" width="{v['tall'][0]}" height="{v['tall'][1]}"><img src="{{{{R}}}}img/{id}-wide.webp" alt="The {v['name']} window" width="{v['wide'][0]}" height="{v['wide'][1]}"></picture><button class="btn open">Try the controls</button></div>"""

def card(id):
    v = P[id]
    return f"""<li><a href="{{{{R}}}}plugins/{id}/"><img src="{{{{R}}}}img/{id}-poster.webp" alt="{v['name']} poster" width="672" height="848" loading="lazy"><h3>{v['name']}</h3><p>{v['what']}</p></a><div class="row"><span class="price">{euro(v['price'])}</span>{buy(id, v['name'], 'ghost')}</div></li>"""

saving = sum(v["price"] for v in P.values()) - BUNDLE["price"]
bundle = f"""<section class="bundle"><div class="wrap"><img src="{{{{R}}}}img/mark-x.svg" alt="" width="220" height="220" loading="lazy"><div><h2>All four for {euro(BUNDLE['price'])}</h2><p>SPINDLE, SPRINGBOARD, SWITCHBOARD and SEASICK together. That is {euro(saving)} less than buying them one by one.</p>{buy('all-four', BUNDLE['name'], 'dark')}</div></div></section>"""

first = P["spindle"]
page("", "Onto Audio: plugins you can try before you buy", "Audio plugins for macOS. Try the real plugin windows in your browser, listen to them, and buy with VAT included.", f"""
<section class="hero wrap"><div class="herotop"><h1>Turn the knobs before you buy.</h1><p>These are the plugins themselves, running in your browser. Pick one and try every control. Each one also has a free 14-day trial for your DAW.</p></div>
<div class="tabs" role="group" aria-label="Choose a plugin">{''.join(f'<button data-show="{k}" aria-pressed="{"true" if k == "spindle" else "false"}"><b>{v["name"]}</b><span>{v["what"]}</span></button>' for k, v in P.items())}</div>
{live('spindle')}
<div class="under"><p id="showline">{first['line']}</p><a id="showlink" class="go" href="plugins/spindle/">More about SPINDLE</a></div></section>
<section class="wrap" id="plugins"><div class="head"><h2>Plugins</h2><p class="vat"><span data-vatnote>VAT included</span>. <label>Prices for <select data-country id="listcountry"></select></label></p></div>
<ul class="cards">{''.join(card(k) for k in P)}</ul></section>
{bundle}
<section class="wrap facts"><div><h2>One price, no surprises</h2><p>Where VAT applies, it is already in the price. If your country adds a sales tax instead, you see it before you pay.</p></div><div><h2>Buy once, keep it</h2><p>No subscription. You pay one time and the plugin is yours to use, with updates to version 1 included.</p></div><div><h2>14 days to change your mind</h2><p>If a plugin is not for you, you get your money back, even after you have installed it. <a href="refund/">How refunds work</a></p></div></section>
""", "home.js", "home")

specs = """<dl class="specs"><div><dt>Computer</dt><dd>Mac with Apple silicon or Intel, macOS 11 or later</dd></div><div><dt>Format</dt><dd>VST3</dd></div><div><dt>Works in</dt><dd>DAWs that load VST3 effects, such as Ableton Live, Cubase, Reaper, Bitwig Studio and Studio One</dd></div><div><dt>Licence</dt><dd>One person, up to three of your own computers</dd></div></dl>"""
for id, v in P.items():
    others = [k for k in P if k != id]
    takes = [dict(name=n, src=f"{id}-{i}.m4a", dry=f"dry-{d}.m4a", note=t) for n, i, d, t in v["takes"]]
    rec = f'''<div class="listen"><script type="application/json">{json.dumps(takes, ensure_ascii=False)}</script><h2>Listen</h2>
<div class="takes" role="group" aria-label="Recordings">{''.join(f'<button data-take aria-pressed="{"true" if i == 0 else "false"}">{esc(t["name"].title() if t["name"].isupper() else t["name"])}</button>' for i, t in enumerate(takes))}</div>
<div class="deck"><button class="play" aria-label="Play"></button><canvas role="slider" tabindex="0" aria-label="Position in the recording" aria-valuemin="0"></canvas><span class="time"></span></div>
<div class="row"><p class="note">{takes[0]['note']}</p><div class="ab" role="group" aria-label="Compare"><button data-dry="0" aria-pressed="true">With {v['name']}</button><button data-dry="1" aria-pressed="false">Without</button></div></div><p class="bad" hidden>The recording could not be loaded. Check your connection and press play again.</p></div>'''
    loops = v.get("loops"); rig = "" if not loops else f'''<div class="rig"><script type="application/json">{json.dumps(dict(id=id, preset=takes[0]["name"], takes=[dict(name=n, src=f"dry-{d}.m4a") for n, d in loops]))}</script>
<div class="deck"><button class="play" aria-label="Play"></button><canvas role="slider" tabindex="0" aria-label="Position in the recording" aria-valuemin="0"></canvas><span class="time"></span></div>
<div class="rigrow"><div class="takes" role="group" aria-label="Recording">{''.join(f'<button data-take aria-pressed="{"true" if i == 0 else "false"}">{n}</button>' for i, (n, d) in enumerate(loops))}</div><div class="ab" role="group" aria-label="Compare"><button data-dry="0" aria-pressed="true">Plugin on</button><button data-dry="1" aria-pressed="false">Plugin off</button></div><label class="vol">Volume<input type="range" min="0" max="100" value="80"></label></div>
<p class="note" role="status">Press play, then turn any knob: you hear {v['name']} itself, running in your browser.</p></div>'''
    offer = f'<div class="offer"><span class="price">{euro(v["price"])}</span><span class="vatline" data-vatnote>VAT included</span>{buy(id, v["name"])}<a class="try" href="{DOWNLOADS}{v["name"]}-macOS-VST3.zip">Try it free for 14 days</a></div>'
    page(f"plugins/{id}/", f"{v['name']}, {v['what'].lower()}", v["line"], f"""
<section class="wrap title"><div><h1>{v['name']}</h1><p class="lead">{v['line']}</p></div>{offer}</section>
<section class="wrap">{live(id)}{rig}</section>
{f'<section class="wrap split"><p class="intro">{v["intro"]}</p>{rec}</section>' if not rig else f'<section class="wrap split" data-instead hidden><p class="why intro"></p>{rec}</section><section class="wrap"><p class="intro wideintro">{v["intro"]}</p></section>'}
{''.join(f'<section class="wrap feat"><img src="{{{{R}}}}img/{id}-{pic}.webp" alt="" loading="lazy"><div><h2>{h}</h2><p>{t}</p></div></section>' for pic, h, t in v['feats'])}
<section class="wrap split"><div><h2>More controls</h2><dl class="more">{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in v['more'])}</dl></div><div><h2>What you need</h2>{specs}</div></section>
<section class="closing"><div class="wrap title"><div><h2>{v['name']}</h2><p>Pay once. 14 days to change your mind.</p></div>{offer}</div></section>
<section class="wrap"><div class="head"><h2>More plugins</h2></div><ul class="cards three">{''.join(card(k) for k in others)}</ul></section>
""", "product.js", "product")

page("cart/", "Cart", "Your cart.", """
<section class="wrap narrow"><h1 id="carthead" tabindex="-1">Cart</h1>
<div id="empty" hidden><p>Your cart is empty.</p><p><a class="btn" href="{{R}}#plugins">See the plugins</a></p></div>
<div id="full" class="checkout" hidden><div><ul id="lines" class="lines"></ul>
<div id="swap" class="swap" hidden><p id="swaptext"></p><button id="swapbtn" class="btn dark">Switch to the bundle</button></div></div>
<aside><h2>Your order</h2>
<label class="field">Country<select data-country id="country"></select></label>
<div id="bizbox"><label class="check"><input type="checkbox" id="biz"> I am buying for a company with a VAT number</label>
<div id="bizfields" hidden><label class="field">Company name<input id="company" autocomplete="organization"></label><label class="field">VAT number<input id="vatid" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="vatsay"></label><p id="vatsay" class="hint"></p></div></div>
<dl id="sums" class="sums" aria-live="polite"></dl><p id="where" class="hint"></p>
<button id="pay" class="btn wide">Continue to payment</button><p id="payerr" class="bad" role="alert" hidden></p>
<p class="hint">Payment, invoice and VAT are handled by Paddle, our reseller. By ordering you accept the <a href="{{R}}terms/">terms</a>. You have <a href="{{R}}refund/">14 days</a> to change your mind.</p></aside></div></section>
<dialog id="payment" aria-labelledby="payhead"><h2 id="payhead">Payment comes here</h2><p>In the finished store, Paddle's payment window opens at this point and takes cards, PayPal, Apple Pay and Google Pay. For now, the button below skips it. Everything after it is real: the licence key, the download and the activation.</p><dl id="paysums" class="sums"></dl><form id="payform"><label class="field">Name on the licence<input id="paidname" required maxlength="60" autocomplete="name"></label><button id="paynow" class="btn wide">TEST: buy without paying</button></form><p id="testerr" class="bad" role="alert" hidden></p><button id="payno" class="link">Back to the cart</button></dialog>
""", "cart.js")

page("order/", "Your order", "Your order.", """
<section class="wrap narrow"><div id="none"><h1>No order here</h1><p>This page shows an order right after you buy, on the same device. Your receipt email has the download links as well.</p><p><a class="btn" href="{{R}}#plugins">See the plugins</a></p></div>
<div id="mail" hidden><h1>Thank you</h1><p>Your payment went through. The receipt, download links and licence keys are on their way to your email.</p></div>
<div id="wait"><h1 id="waithead">Opening your order</h1><p id="waittext">One moment.</p></div>
<div id="have" hidden><h1 id="havehead">Thank you. It is yours.</h1><p class="lead" id="havelead"></p><ul id="got" class="lines got"></ul>
<div class="split"><div><h2>Install</h2><p>This test edition is not registered with Apple yet, so macOS blocks it if you download it by hand. The easy way is to open Terminal, paste this line and press Return:</p><p class="cmd"><code id="line"></code> <span id="copyline"></span></p>
<ol class="steps"><li>Restart your DAW, or rescan its plugins.</li><li>Open the plugin and press Activate in browser. You can also paste the key into the plugin.</li></ol><p><a href="{{R}}support/#install">Installing by hand</a></p></div>
<div><h2>Receipt</h2><dl id="receipt" class="sums"></dl><p><button id="print" class="link">Print this page</button></p><p id="keep" class="hint" hidden>This browser remembers your order. To open it somewhere else, keep the link to this page. <span id="keeplink"></span></p></div></div></div></section>""", "order.js")

page("licences/", "Your licences", "Your licence keys and the computers they are used on.", """
<section class="wrap narrow"><h1>Your licences</h1><p class="lead under1">See your keys and the computers they are used on. To change computers, remove the old one here.</p>
<ul id="mine" class="lines licences"></ul>
<form id="find" class="form"><label class="field">Licence key<input id="key" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ONTO-XXXXX-XXXXX-XXXXX-XXXXX" maxlength="60"></label><button class="btn">Show this licence</button><p id="finderr" class="bad" role="alert" hidden></p></form></section>""", "licences.js")

page("activate/", "Activate", "Activate a plugin on a computer.", """
<section class="wrap narrow text"><div id="online" hidden><h1>Activate your plugin</h1><p class="lead" id="what"></p><p>The plugin shows the same code: <b id="code" class="code"></b> If it does not, close this page.</p>
<form id="linkform" class="form" hidden><div id="linkpick"></div><label class="field">Licence key<input id="linkkey" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ONTO-XXXXX-XXXXX-XXXXX-XXXXX" maxlength="60"></label><button id="linkgo" class="btn">Activate on this computer</button></form>
<p id="linkerr" class="bad" role="alert" hidden></p><div id="linkdone" class="swap" tabindex="-1" hidden><p><b>Activated.</b> Go back to your music program. The plugin opens by itself in a few seconds.</p></div></div>
<div id="offline"><h1>Activate without internet</h1><p class="lead">For a studio computer that is never online.</p><ol class="steps"><li>In the plugin choose No internet here?, then Save request file.</li><li>Bring that file to this computer and open it below. You get a licence file back.</li><li>Take the licence file to the studio computer and open it in the plugin.</li></ol>
<div class="form"><label class="field">Request file<input id="file" type="file" accept=".ontorequest"></label></div><p id="fileerr" class="bad" role="alert" hidden></p>
<form id="fileform" class="form" hidden><p id="filewhat" class="name"></p><div id="filepick"></div><label class="field">Licence key<input id="filekey" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ONTO-XXXXX-XXXXX-XXXXX-XXXXX" maxlength="60"></label><button id="filego" class="btn">Get the licence file</button><p id="filedone" class="hint" hidden>The licence file is in your downloads.</p></form></div></section>""", "activate.js")

page("support/", "Support", "Installing, licences, VAT and refunds.", """
<section class="wrap narrow text"><h1>Support</h1><p class="lead">Write to <a href="mailto:support@onto.audio">support@onto.audio</a> with your order number and the name of your DAW.</p>
<h2 id="install">Installing</h2>
<h3>Installing by hand</h3><p>Download the zip file from your order and open it. In Finder choose Go, Go to Folder, type <code>~/Library/Audio/Plug-Ins/VST3</code> and drag the plugin into that folder. This test edition is not registered with Apple yet, so macOS stops it the first time: open System Settings, Privacy and Security, scroll down and press Open Anyway.</p>
<h3>My DAW does not show the plugin</h3><p>Quit the DAW, start it again and rescan plugins in its settings. In Ableton Live this is under Settings, Plug-Ins: switch on VST3 System Folders and press Rescan.</p>
<h3>Does it run on Windows?</h3><p>Not yet. The plugins are for macOS 11 or later, on Apple silicon and Intel.</p>
<h3>Can I use it on two computers?</h3><p>Yes, on up to three computers that you use yourself. <a href="{{R}}licences/">See or remove your computers</a>.</p>
<h2>Licences</h2>
<h3>How do I activate a plugin?</h3><p>Open it in your DAW and press Activate in browser, or paste your licence key. It takes a few seconds and is done once per computer.</p>
<h3>Does the plugin need the internet?</h3><p>Only for the activation. After that it works offline. Now and then it asks our server, quietly, whether the licence was refunded or moved; if there is no answer, it simply keeps working.</p>
<h3>My studio computer has no internet</h3><p>You can <a href="{{R}}activate/">activate it with a file</a> instead.</p>
<h3>What happens without a licence?</h3><p>The plugin lets your sound through unchanged. Songs still open, stay in time and keep their settings. There is no noise and no crash.</p>
<h3>Can I try before I buy?</h3><p>Yes, every plugin has a 14-day trial with everything switched on. Download it, open it and press Start 14-day trial.</p>
<h2>Buying</h2>
<h3>Who appears on my card statement?</h3><p>Paddle. They are the reseller for our plugins: they take the payment, send the invoice and pay the VAT to the right country.</p>
<h3>Can I buy for my company without VAT?</h3><p>Yes, if your company is in the EU and has a valid VAT number. Tick the company box in the cart and enter the number. The invoice then says that your company accounts for the VAT.</p>
<h3>Why does the VAT change with the country?</h3><p>VAT on downloads is charged at the rate of the country where the buyer lives. The price you pay stays the same, only the VAT inside it differs.</p>
<h3>I lost my key</h3><p>Look under <a href="{{R}}licences/">Your licences</a> in the browser you bought with, or write to us from the email address you bought with.</p></section>""")

page("about/", "About", "Who makes the plugins.", """
<section class="wrap narrow text"><h1>We make plugins around one idea at a time</h1><p class="lead">A motor that hears how hard you play. A spring worked out from the physics of the wire. A separate amplifier for every key.</p>
<p>Each Onto Audio plugin starts with a question about how sound behaves and stays with it. The windows are drawn to show what is happening, so that you can take hold of the picture and move it.</p>
<p>We think you should know what you are buying. That is why the real plugin window is on every page, why each recording can be compared with the untouched sound, and why you can get your money back for 14 days.</p>
<p><a class="btn" href="{{R}}#plugins">See the plugins</a></p></section>""")

page("refund/", "Refunds and withdrawal", "14 days to change your mind.", """
<section class="wrap narrow text"><h1>Refunds and withdrawal</h1><p class="lead">You have 14 days from the day you buy. You do not have to give a reason, and it does not matter whether you have downloaded the plugin.</p>
<p>The money goes back the way you paid, within 14 days of your message. After that the licence key stops working and we ask you to delete the plugin.</p>
<h2 id="wd">Withdraw from contract here</h2>
<form id="withdraw" class="form"><label class="field">Order number<input id="orderno" required autocomplete="off"></label><label class="field">Your name<input id="name" required autocomplete="name"></label><label class="field">Email you bought with<input id="mail" type="email" required autocomplete="email"></label><button class="btn">Continue</button></form>
<div id="confirm" class="swap" tabindex="-1" hidden><p>You are withdrawing from order <b id="cfno"></b>. The confirmation goes to <b id="cfmail"></b>.</p><button id="yes" class="btn dark">Confirm withdrawal</button> <button id="back" class="link">Go back</button></div><p id="wderr" class="bad" role="alert" hidden></p>
<div id="done" class="swap" tabindex="-1" hidden><p><b>Your withdrawal is recorded</b>, <span id="donetime"></span>. The licence key has stopped working, and the plugin locks the next time it is online. In the finished store the money goes back and a confirmation email is sent; the test store does neither.</p></div></section>""", "refund.js")

todo = lambda s: f'<mark>{s}</mark>'
draft = '<p class="draft">Draft for the partners. A lawyer should read it before the store opens. Marked parts are still to be filled in.</p>'
page("terms/", "Terms and licence", "Terms of sale and licence.", f"""
<section class="wrap narrow text"><h1>Terms and licence</h1>{draft}
<h2>Who sells to you</h2><p>The plugins are made by {todo('registered company name')}, called Onto Audio here. Orders are handled by our online reseller Paddle, who is the seller named on your invoice. Paddle's buyer terms apply to the payment.</p>
<h2>What you get</h2><p>A licence to use the plugin without a time limit, for one person, on up to three computers that person uses. You may use it in any music or sound work, paid or unpaid. Nothing you make with it belongs to us.</p>
<h2>What is not allowed</h2><p>Sharing, renting or reselling the plugin or its licence key, or passing on changed copies of it. Getting around the licence check is not allowed either. Rights that the law gives you, such as studying the software where that is allowed, are not affected.</p>
<h2>Activation</h2><p>The plugin is activated once on each computer, over the internet or with a file. After that it works without a connection. You can remove a computer yourself and use its place for another, up to six times a year; after that, write to us. If we ever stop running the licence server, activated plugins keep working, and we will release a version that needs no activation.</p>
<h2>Trial</h2><p>Each plugin can be tried for 14 days on a computer, free and without giving us your name.</p>
<h2>Updates</h2><p>Updates within version 1 are free. We tell you by email when an update matters for security or for your DAW, if you have bought from us.</p>
<h2>Price and VAT</h2><p>Prices are in euros. Where VAT applies, it is included in the price shown.</p>
<h2>Changing your mind</h2><p>You can withdraw within 14 days, also after downloading. <a href="{{{{R}}}}refund/">Withdraw here</a>.</p>
<h2>If something is wrong</h2><p>Your legal rights as a consumer apply if a plugin is faulty. Write to us first and we will try to fix it.</p>
<h2>Law</h2><p>These terms follow the law of {todo('Estonia, to be confirmed')}. If you are a consumer, the protections of the country you live in still apply.</p></section>""")
page("privacy/", "Privacy", "What we store and why.", f"""
<section class="wrap narrow text"><h1>Privacy</h1>{draft}
<h2>Looking around</h2><p>There are no tracking cookies and no advertising on this site, and we use no analytics. The plugins you try run inside your own browser. Files you drop on them are not uploaded.</p>
<h2>What stays on your device</h2><p>Your cart, your chosen country, company details you type in the cart and the links to your orders are kept in your browser's storage, so that they are there when you come back. You can clear them in your browser.</p>
<h2>When you buy</h2><p>Paddle collects your email, country, address where needed and payment details to take the payment, send the invoice and pay VAT. We receive your email, country and what you bought, to deliver the plugin and help you later. We never see your card number.</p>
<h2>When you activate or try a plugin</h2><p>The plugin sends your licence key, a one-way code made from the computer's hardware number, and the kind of Mac it is. We keep the code, the kind of Mac and the date, so that a licence works on three computers and a trial starts once. The hardware number itself is not sent. About once a day, when it is online, the plugin sends the code again to ask whether the licence still stands. It sends nothing about you or your music.</p><p>To stop abuse we count requests per internet address, using a code that changes and is deleted, not the address. The licence server runs at Cloudflare.</p>
<h2>Hosting</h2><p>The site is served by {todo('final hosting provider')}, which sees your IP address when it sends you a page.</p>
<h2>Your rights</h2><p>You can ask what we hold about you, have it corrected or deleted, and complain to your data protection authority. Write to {todo('privacy contact')}.</p></section>""")
page("company/", "Company details", "Who is behind Onto Audio.", f"""
<section class="wrap narrow text"><h1>Company details</h1>{draft}
<dl class="specs"><div><dt>Company</dt><dd>{todo('registered name, for example Onto Audio OÜ')}</dd></div><div><dt>Address</dt><dd>{todo('street, postcode, city')}, {todo('Estonia, to be confirmed')}</dd></div><div><dt>Represented by</dt><dd>{todo('names of the directors')}</dd></div><div><dt>Register</dt><dd>Estonian Business Register, {todo('registry code')}</dd></div><div><dt>VAT number</dt><dd>{todo('EE and nine digits, if registered for VAT')}</dd></div><div><dt>Email</dt><dd>support@onto.audio</dd></div></dl></section>""")

if __name__ == "__main__":
    for d in ("css", "js", "fonts", "live", "audio", "img"):
        shutil.rmtree(OUT / d, ignore_errors=True); shutil.copytree(SRC / d, OUT / d)
    shutil.copy(SRC / "install.sh", OUT / "install.sh")
    (OUT / ".nojekyll").write_text(""); (OUT / "robots.txt").write_text("User-agent: *\nDisallow: /\n" if PREVIEW else "User-agent: *\nAllow: /\n")
    shutil.copy(OUT / "order/index.html", OUT / "404.html")
    print("built", sum(1 for _ in OUT.rglob("*") if _.is_file()), "files")
