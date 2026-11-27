import re, sys
from playwright.sync_api import sync_playwright
qid = sys.argv[1]
B = "http://localhost:3000"
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = br.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(B + "/"); pg.screenshot(path="/home/claude/uitest/1-landing.png", full_page=True)
    pg.goto(B + "/dashboard"); assert "/login" in pg.url, pg.url
    pg.fill("#username", "volopay"); pg.fill("#password", "wrong"); pg.click("button[type=submit]")
    pg.wait_for_url(re.compile("error=1")); print("bad login rejected")
    pg.fill("#username", "volopay"); pg.fill("#password", "daawat-demo"); pg.click("button[type=submit]")
    pg.wait_for_url(B + "/dashboard"); pg.screenshot(path="/home/claude/uitest/2-dashboard.png", full_page=True)
    pg.goto(B + f"/dashboard/quotes/{qid}"); pg.wait_for_url(re.compile("/dashboard/quotes/"))
    pg.wait_for_selector("text=Activity")
    # edit: guests 350 -> 400, change biryani price, save
    guests = pg.locator("label:has-text('Guests') + input"); guests.fill(str(int(guests.input_value()) + 50))
    total_before = pg.locator(".grand span").nth(1).inner_text()
    pr = pg.locator("input[value='Hyderabadi mutton dum biryani']").locator("xpath=ancestor::tr").locator("input[aria-label=Price]"); pr.fill(str(int(float(pr.input_value())) + 20))
    total_after = pg.locator(".grand span").nth(1).inner_text()
    print("live total:", total_before, "->", total_after)
    pg.click("text=Save changes"); pg.wait_for_selector("button:has-text('Saved')")
    pg.screenshot(path="/home/claude/uitest/3-editor.png", full_page=True)
    pg.click("text=Mark as sent"); pg.wait_for_selector("text=Move back to draft")
    # client view in a fresh context (no login)
    c = br.new_context().new_page()
    c.goto(B + f"/q/{qid}"); c.screenshot(path="/home/claude/uitest/4-client.png", full_page=True)
    c.fill("#name", "Imran Khan"); c.click("button:has-text('Accept quote')")
    c.wait_for_selector("text=Accepted by Imran Khan"); print("client accepted")
    c.screenshot(path="/home/claude/uitest/5-accepted.png", full_page=True)
    # editor picks up acceptance via polling
    pg.wait_for_selector("text=accepted by Imran Khan", timeout=15000); print("editor saw acceptance live")
    pg.screenshot(path="/home/claude/uitest/6-editor-accepted.png", full_page=True)
    print("page errors:", errors)
    br.close()
