# Service worker (l'ancienne version reste active après un rechargement) et ancien fichier remplacé par la page
# d'accueil : contrôlés le 28 décembre 2026 dans Chrome avec un vrai serveur local ; le second aussi dans Firefox ci-dessous.
from jslib import *
SANS="OUT.filter(x=>!/^Un/.test(x)).join(', ')"

card('published-is-not-received','Published is not received','A release does not reach everybody at once. Some have a tab open since Monday, others an old file in memory, others an application installed last month. For hours or weeks, several versions of your code are alive. Count them in the reports, and decide how long you serve the oldest.','Released at 2 pm; at 6 pm, 12% of visits still run the old code.','Several versions of the site live at the same time in the hands of visitors.')
card('files-of-yesterday','Files of yesterday','A page opened before the release will ask for the pieces of its own version. If the server has deleted them, a click breaks. Publish the new files first, the page that names them last, and keep the old ones for a while. Many hosts can do it: check that yours does.','cart-a1.js stays available after the arrival of cart-b2.js.','Keeping the pieces of earlier versions for pages that are still open.')
card('tab-left-open','Tab left open','A tab can live for weeks with the code of its first day. It sends the old format to a server that has changed. The server must understand both for a time, or refuse clearly. The page can compare its version and propose to reload at a quiet moment, never in the middle of a form.','"A new version is ready": shown after the order is sent.','Handling a page opened long before the current version of the server.')
card('reload-without-a-loop','Reload without a loop','A missing piece of code after a release is often repaired by reloading. But if the file is really broken, the page reloads for ever. Write down that you have already tried, only once per version, then show a message with a way out. Before reloading, keep what the person has typed.','sessionStorage: "already reloaded for version 42".','Trying the repair once, then saying clearly that it did not work.')
card('worker-that-stays','Worker that stays','A service worker can answer in place of the network. A new one is installed, then waits: the old one keeps the open pages, even after a reload, until all of them are closed. Forcing it with skipWaiting can mix old pages and new files. Prefer asking the person, then reload.','"Update" button: the new worker takes over, the page reloads.','The script that manages offline access changes only once its pages are closed.')
card('format-with-a-number','Format with a number','What you store at the visitor will be read by code written in two years. Put a version number next to the data. On reading, climb one step at a time: 1 to 2, then 2 to 3. Each step is small and tested with a real old example. Without a number, you have to guess from the shape.','{ v: 1, theme: "dark" } becomes { v: 2, look: { theme: "dark" } }','Noting which shape was saved, in order to convert it step by step.')
card('data-does-not-go-back','Data does not go back','Going back to the old code takes a minute. The data already written in the new format stays. Before releasing, ask: could the previous version read what this one writes? If not, first release a version that reads both, and write the new format later, when going back is no longer planned.','Release 1 reads A and B. Release 2 writes B.','Checking that the former code can still read what the new one has saved.')
card('errors-far-from-you','Errors far from you','On your computer everything works. At the visitors, the phone is old, the network drops, the translation changes the page. Listen to error and to unhandledrejection, which are two different events, and send them to yourself. What throws nothing, such as an empty list, needs another signal.','A button that does nothing: no error, but orders fall.','Learning about failures that happen on devices you will never see.')
card('noise-in-the-reports','Noise in the reports','Many reported errors do not come from you: browser extensions, robots, cut connections, scripts of others. Group the identical ones, look at how many people are touched, and at what they could no longer do. An error seen 9,000 times by one robot matters less than 12 payments refused.','"Script error." without details: a file from another site.','Sorting what is reported by people affected and not by number of lines.')
card('rate-by-version','Rate by version','Twice as many errors may mean twice as many visitors. Divide the visits touched by all the visits, then separate by version of the code. If only the new one goes up, you have a suspect. If all go up, look elsewhere: supplier, network, campaign. Compare the same hours and similar devices.','Version 41: 0.3%. Version 42: 2.1%. Same hour, same phones.','Dividing failures by visits, separately for each release, before accusing.')
card('report-worth-reading','Report worth reading','An error alone says little. Add the version of the code, the type of page, the last action, the browser. Leave out what was typed, identifiers and tokens, even in the address. Send it early: sendBeacon helps on leaving, without a guarantee. And limit the number.','v42, /cart, click on Pay, offline: true.','Adding the circumstances to a failure, without any personal information.')
card('undo-first','Undo first, understand after','When a release hurts visitors, going back stops the damage while you look for the cause. Correcting in a hurry adds a second change that nobody has tested. Not if the old version cannot read the new data or talk to the other services, or if the fault comes from elsewhere.','Payment broken at 2:05 pm, previous version back at 2:09 pm.','Stopping the harm by returning to the earlier state, then searching calmly.')
card('small-steps-often','Small steps, often','A release with forty changes that breaks something gives forty suspects. With two changes, the answer is almost there. Small releases are also easier to reread and to cancel. If each one costs half a day, the thing to repair is the way of releasing, not the frequency.','Every day two changes, rather than one big evening a month.','Publishing little at a time so that a fault is easy to find.')
card('silence-of-a-small-sample','Silence of a small sample','No error on 300 visits proves little: a fault that touches each visit 1 time in 100, independently, would stay hidden about one time in twenty. Decide before starting how many visits you need, how long you wait, and what would make you stop. For a rare action, count the action, not the visits.','2,000 visits but 6 payments: nothing is known about payment.','Knowing how many visits are needed before believing that a trial is clean.')
card('switch-with-an-end-date','Switch with an end date','A switch that hides new code allows a gentle start and a quick stop. But each one doubles the possible states: six of them make 64. Give it an owner and a date of removal, test both positions while it lives, then delete the losing branch. A forgotten switch wakes up one day.','new-cart: owner Ines, to be removed on 1 March.','Removing the conditions of a gradual launch when it is finished.')
card('retries-that-finish-it-off','Retries that finish it off','The server is weak, every page tries again at once, and the server falls for good. Space the attempts out, 1, 2, then 4 seconds, add a little chance so that all do not return together, and stop after a few. Respect Retry-After. Repeat a payment only if the server can recognize it.','10,000 pages, 3 new attempts each: up to 30,000 extra requests.','Spacing out new attempts so as not to crush a service in difficulty.')
card('force-repairs-nothing','Force repairs nothing','A red alert, a command with --force, and the screen turns green. npm may have installed another major version, with other rules. Read what will change, look at whether the flaw can be reached in your use, update separately, then run the tests. Green only means "nothing above the chosen level".','npm audit fix --force: a tool jumps from version 4 to 6.','Reading what an automatic correction changes instead of accepting it blindly.')
card('replace-room-by-room','Replace room by room','Starting again from zero looks faster, because nobody sees yet all that the old code knows. During that time, nothing new reaches the customers. Replace one part, put it into service, remove the old one, then go on. You can stop at any step with something that works.','First the search, then the cart. The rest stays old, and lives.','Renewing an old project piece by piece while it goes on serving.')
card('odd-line-with-a-past','Odd line with a past','A strange condition in old code may be useless, or may be the only trace of a serious incident. Before deleting it, look for its history, its author, a test, and count whether it still serves. If nobody knows, record its use for a while. Then delete it alone, in a change easy to cancel.','if (country === "MC"): added after a week of blocked orders.','Looking for the reason of a surprising instruction before removing it.')
card('fast-code-slow-proof','Fast code, slow proof','An AI writes 500 lines in a minute. Understanding them takes as long as before. Ask for small pieces, reread what you could explain to somebody, and write yourself the examples that must pass. If the same AI writes the code and its tests, both can share the same misunderstanding.','Your examples first: quantity 0, empty cart, price at 12.505.','Checking generated work with examples decided by yourself.')

q(Q('The new version was published at 2 pm. At 3 pm, some errors still come from the old one. What is the most likely explanation?',['It is expected: some tabs are still open','The publication failed for part of the files','These visitors have refused the new version','The error reports are one hour late'],'A page already open keeps its code. Look at the share of the old version going down hour after hour: it is its speed that tells you when to stop serving it.'),
  Q('You want to remove an old address of the API. What do you look at first?',['How many calls it still receives, and from whom','How long ago the new address was put online','Whether your own browser still uses it today','Whether the team has finished the new pages'],'Tabs left open, installed applications and partners do not follow your calendar. When the calls are close to zero, announce, then remove.'))
q(JV('Since the release, some visitors get this error on opening the cart. What is the most likely cause?','''
TypeError: Failed to fetch
dynamically imported module:
/assets/cart-a1b2.js
''',['Their page asks for a file of the old version','Their cart contains a product that was removed','Their browser does not know how to read modules','Their connection is too slow for the new cart'],'The name contains a code that changes with the content. A page opened before the release asks for its own piece, which the server may have deleted. Check that, then keep the old files for some time.','text'),
  Q('In what order do you put a new version online?',['The new files, then the page that names them','The page, then the new files that it names','The old files are deleted, then all is sent','The order does not matter, if it is quick'],'If the page arrives first, a visitor can ask for a file that does not exist yet. And if the old files are deleted, the pages already open break.'))
js('ancien fichier','import("data:text/html,<p>").then(()=>console.log("ok"),e=>console.log(e.name))','TypeError')
q(Q('Which rule do you give for index.html, which names the files of the version?',['Keep it, but ask the server before reusing it','Keep it for a year, like the files with a code','Keep it for a day, so that visitors save time','No rule: each browser will decide for itself'],'With no-cache, the page is checked at each opening, and a short answer is enough if nothing has changed. The files with a code in their name can stay for a year, as a new version has a new name.'),
  Q('The server gives neither Cache-Control nor Expires for index.html. What is the risk?',['A browser may reuse an old copy for a while','None: a browser must then ask at each opening','The page is refused, for lack of instruction','The page is kept for exactly one full year'],'Without an instruction, browsers are allowed to estimate a duration, often from the date of last change. Some visitors stay on the old version, and nobody knows for how long. Give an instruction to each response.'))
q(JV('A piece of code is missing after a release, so the page reloads itself. What is the risk?','''
import("/cart.js").catch(() => {
  location.reload()
})
''',['An endless loop, if the file stays missing','A second cart, created by the second loading','A slower page, as the cart is loaded twice','No risk: a reload repairs a missing file'],'If the cause is not an old page, the reload finds the same failure. Try once, remember it, then show a message. What was typed must be kept before.'),
  Q('A new version is ready while someone fills in a long form. What do you do?',['Propose it, and reload after the form is sent','Reload at once, as the old version is outdated','Reload at once, with a message that explains it','Wait for the person to close the browser one day'],'The old page can still work if the server accepts its format. Reloading in the middle of an entry destroys work for a gain that the person does not see.'))
q(Q('A site has a service worker. A new one is installed and waiting, without forcing its turn. The person reloads the only tab open. Which worker handles the page?',['The old one: the new worker is still waiting','The new one: a reload replaces the worker','Both of them: each one handles half of the files','Neither: two workers cannot live together'],'By default, the new worker takes over when no page uses the old one any more, and a reload is not enough. What the person sees depends on the old worker: an old page if it answers from its store, a recent one if it asks the network first.'),
  Q('The new service worker calls skipWaiting() as soon as it is installed. What must you check?',['That it can serve pages of the old version','That it is smaller than the old one was','That visitors have accepted the notifications','That the old one was published on the same day'],'It takes control of pages already open, which were built with other files. If it has emptied the old store, these pages lose their pieces.'))
q(J('A visitor comes back with settings saved last year. The new version expects size. What does it print?','''
const saved = JSON.parse(
  '{"look":{"theme":"dark"}}')
const base = {
  look: { theme: "light", size: 16 }
}
const s = { ...base, ...saved }
console.log(s.look.size)
''',['undefined','16','dark','An error on size'],'The spread only merges the first level: the old look replaces the whole new one, default values included. Convert the data step by step, rather than hoping for a merge.'),
  J('Data of format 1 is read by the current version. What does this print?','''
const steps = {
  1: d => ({ v: 2, name: d.n }),
  2: d => ({ v: 3, names: [d.name] })
}
let d = { v: 1, n: "Ana" }
while (steps[d.v]) d = steps[d.v](d)
console.log(d.v, d.names[0])
''',['3 Ana','2 Ana','3 undefined','1 Ana'],'Each step only knows the next one, and the loop links them together. Someone who comes back after two years follows the same path as the others.'))
q(Q('Version 42 saves the cart in a new format. You must go back to version 41. What do you fear?',['That 41 cannot read the carts written by 42','That 42 deletes the files needed by 41','That visitors refuse to go back to 41','That 41 takes much longer to publish'],'The code goes back, the data does not. If 41 fails on these carts, going back makes things worse for the very people who have just used the site.'),
  Q('How do you prepare a change of format so that you can still go back?',['First read both formats, write the new one later','First write the new one, read both of them later','Change reading and writing in a single release','Convert everything during the night, then release'],'After the first release, going back is easy, since nothing new is written. When it has proved itself, the second one writes the new format, and the previous version can read it.'))
q(J('The two failures take place. How many does this counter see?','''
let seen = 0
addEventListener("error",
  () => seen++)
setTimeout(() => {
  throw new Error("A") }, 0)
Promise.reject(new Error("B"))
setTimeout(() =>
  console.log(seen), 40)
''',['1','2','0','It stops at the first'],'A forgotten promise does not trigger error, but unhandledrejection. Listen to both, or a whole family of breakdowns stays invisible.',expr=SANS),
  J('The first script fails. What does the page print?','''
<script>
  null.length
  console.log("A")
</script>
<script>
  console.log("B")
</script>
''',['B','A, B','Nothing at all','A'],'A failure stops its own script, not the following ones. The page therefore looks alive, with a piece missing. Without a report, you would only learn it from a customer.',expr=SANS))
q(J('The server has renamed name to fullName. What does this code print?','''
const answer = {
  user: { fullName: "Ana" }
}
const n = answer.user?.name ?? "Guest"
console.log("Hello " + n)
''',['Hello Guest','Hello Ana','Hello undefined','An error on name'],'The careful code hides the breakdown: no error, no report, and everybody becomes a guest. A default value is good for what may be missing; for what must be there, report its absence.'),
  J('The request for orders fails. What does this code print?','''
async function orders() {
  try {
    throw new Error("server down")
  } catch { return [] }
}
orders().then(l => console.log(
  l.length + " orders"))
''',['0 orders','server down','undefined orders','Nothing, the page stops'],'"No orders" and "we do not know" are two different things. If the page shows this, the customer thinks that the purchase was lost, and calls. Show the failure, and report it.'))
q(Q('One error appears 9,000 times, another one 12 times. Which one do you look at first?',['Neither yet: look at who is touched, and by what','The one with 9,000: the number speaks for itself','The one with 12: the rare ones are more serious','Both at once, with two people on each of them'],'The 9,000 may come from one robot, and the 12 from customers who could not pay. Count the people and what they lost, not the lines.'),
  Q('The reports say "Script error.", without a file or a line. What does it usually mean?',['The failure is in a script from another site','The failure is in the first line of your code','The browser is too old to give any details','The visitor has switched off the error reports'],'For safety, the browser hides the details of a script from elsewhere. If it is yours, on another domain, the crossorigin attribute and the right header on the server make them visible.'))
q(JV('Is version 42 at fault?','''
          visits   with an error
v41       40,000             120
v42        5,000             110
''',['Probably: 2.2% against 0.3%','No: it has fewer errors than v41','No: 110 and 120 are almost equal','Impossible to say without the text'],'110 / 5,000 = 2.2% and 120 / 40,000 = 0.3%. Before concluding, check that the visitors are alike: the same hours, the same devices, the same pages.','text'),
  JV('Errors have doubled since yesterday. What do these figures suggest?','''
            v41     v42
yesterday   0.4%    0.4%
today       0.8%    0.8%
''',['A cause that both of the versions share','A fault in v42, which should be withdrawn','A fault in v41, which should be withdrawn','Nothing: the two versions remain equal'],'Both have gone up together, although one of them has not changed. Look at what they share: server, supplier, network, visitors, or old code that a new input upsets. Nothing says that going back would help.','text'))
q(Q('What do you add to an error report to be able to act on it?',['The version, the page and the last action','The name and the address of the person','The full content of the form in progress','A picture of the screen at each second'],'With these three, you can often reproduce it. Remove identifiers from the address of the page. The rest is personal data, a danger if the reports leak.'),
  Q('A failure takes place in a loop, 60 times per second, at 2,000 visitors. What should have been planned?',['A maximum number of reports per page','A faster server to receive the reports','A shorter message in each of the reports','A report every second time, at random'],'The tool for watching becomes a second breakdown: bill, saturation, useful reports drowned. A few per page and per type of error are enough to understand.'))
q(Q('2:00 pm: release. 2:05 pm: payments fail for one customer in three. The old version can read all the data. What do you do?',['Go back to the old version, then investigate','Look for the cause, then publish a correction','Wait half an hour, to have reliable figures','Publish a message on the site, then investigate'],'Each minute costs orders. Going back is a known path; a correction written in a hurry is a second unknown. The reports collected will be enough to understand calmly.'),
  Q('Payments fail since 2:05 pm. The last release dates from yesterday morning. What do you check first?',['What changed at 2:05 pm, at the supplier too','How to go back to the version of the day before','Which line of the last release is responsible','Whether customers have changed their bank card'],'A day without trouble makes the release less suspect. Expired certificate, setting, supplier, full disk: look there first. A fault of the release that appears late remains possible.'))
q(Q('Each release takes half a day, so the team groups 40 changes per month. What do you improve first?',['The release itself, so that it takes minutes','The list of changes, so that it is longer','The meeting before the release, with more people','The day of the release, moved to the weekend'],'The cost pushes people to group, and grouping makes each failure hard to explain. Automate the checks, the publication and the way back: small steps then become natural.'),
  Q('A release with 40 changes breaks the search. What makes the investigation long?',['There are 40 suspects, and they can combine','The search is the hardest page to be tested','The oldest change must be examined first','The visitors describe their problem badly'],'With two changes a day, the culprit would be almost named. The size of a release is a choice, and it is paid for on the day of the breakdown.'))
q(Q('The new version was tried on 300 visits: no error. Could a fault that hits each visit 1 time in 100, independently, still be there?',['Yes: it would stay hidden about 1 time in 20','No: it would have been seen about three times','No: 300 visits are enough for any kind of fault','Yes, but only if all the visitors are robots'],'0.99 multiplied by itself 300 times gives about 5%. Three expected errors do not mean three certain ones. A quick rule: with none in n visits, rates up to about 3 / n remain plausible, at a confidence of 95%.'),
  Q('The new payment page is given to 5% of visitors. After one hour: 2,000 visits, 6 payments, no failure. What do you decide?',['Wait: 6 payments say almost nothing','Open to all: 2,000 visits without failure','Go back: 6 payments are far too few','Open to all, but only during the night'],'The unit is the payment, not the visit. One failure in ten would easily escape with six attempts. Plan in advance the number of payments expected before deciding.'))
q(Q('A site has 6 independent switches, each on or off. How many different states can it be in?',['64','12','6','36'],'2 multiplied by itself 6 times. Nobody tests 64 sites. Remove each switch as soon as its launch is finished.'),
  Q('The new cart has been open to 100% of visitors for two months, behind a switch meant for its launch. Nobody tests the old cart any more. What do you do?',['Remove the switch, and the old cart with it','Keep the switch, in case the old one is needed','Turn the switch off one day a week, to test it','Rename the switch, since the cart is not new'],'The old cart may no longer work: the switch only offers a way back that nobody has tried, and one more path to read. An emergency switch, kept on purpose, must be tested regularly.'))
q(Q('A failed request is tried again 3 times, after 1, 2 then 4 seconds. How long after the first failure does the last attempt start, not counting the requests?',['7 seconds','4 seconds','3 seconds','12 seconds'],'1 + 2 + 4. Doubling leaves the server time to recover. A small random gap prevents thousands of pages from coming back at the same instant.'),
  Q('A page reads a list, and the server answers 503 with Retry-After: 120. What does a well-behaved page do?',['It waits for two minutes before trying again','It tries again at once, up to 120 times','It tries again after 120 milliseconds','It reloads itself, to change its connection'],'The number is in seconds. The server asks for time: thousands of pages that insist would prevent it from coming back. In the meantime, tell the person and keep their work.'))
q(Q('npm audit announces a serious flaw. The correction requires --force. What do you do?',['Read which versions change, then test apart','Run it: a serious flaw comes before all else','Hide the alert until the next major release','Delete the package-lock file, then reinstall'],'--force accepts versions outside what you had allowed, sometimes with other rules. Check too whether the flaw concerns your use: a tool that only serves on your computer is not exposed to visitors.'),
  Q('A new version of a package came out one hour ago, without any security correction. Nothing is urgent. When do you put it in production?',['After a few days, once read and tested','At once, in order to be ahead of the others','At once, but only on the site in production','Never: the version in use works well enough'],'Stolen accounts sometimes publish trapped versions, often discovered within hours or days. Waiting reduces the risk at a low price, without replacing a check. For the correction of a flaw that is being used, the calculation is the opposite.'))
q(Q('The team wants to rewrite the whole shop, "six months at most". What is the biggest risk?',['Months without anything new, then all at once','The new code will be less elegant than the old','Visitors will notice the change of framework','The old code will be deleted a little too soon'],'The old one contains hundreds of forgotten rules, discovered one by one at the end. Replacing part after part puts each discovery into service at once, and allows you to stop.'),
  Q('In which case is it reasonable to rewrite in one go?',['A small part, whose behavior is well known','A large part, that nobody understands any more','A part that works, but whose style has aged','A part that has to change again next week'],'Short, with clear examples of what must come out: the risk is limited and visible. The less we understand an old piece, the more dangerous it is to replace it at one stroke.'))
q(JV('You find this line in old code. Nobody remembers it. What do you do?','''
// do not remove!!!
if (cart.length === 1) await wait(50)
''',['Search its history, then try without it','Remove it: a wait has no place in code','Leave it for ever, as the comment asks','Raise it to 500, to be on the safe side'],'It may hide a problem of order that has since been solved, or that is still there. The history gives the date and the reason. Then remove it alone, watch, and be ready to put it back.'),
  Q('How do you know whether an old function of the site is still used?',['Record its calls for a time, then decide','Ask the most senior person in the team','Search for its name in the code, and nothing more','Delete it on Friday evening, and see on Monday'],'A search does not see calls from outside or names built by the code. Choose the duration carefully: a function for the yearly accounts sleeps for eleven months.'))
q(J('An AI wrote this check for a stock form, which passes it a number. The tester tries 0. What does the console show?','''
function check(stock) {
  if (!stock) return "Missing"
  return "Saved: " + stock
}
console.log(check(0))
''',['Missing','Saved: 0','Saved: ','undefined'],'0 counts as false, and yet an empty stock is a real answer. The code reads well, and its usual cases pass. The examples to be tried are those that you know: zero, empty, very large.'),
  Q('An AI writes a function, then its tests. All are green. What do you know?',['The code passes these tests, nothing more','The code does what the customer has asked for','The code has no fault in the usual cases','The tests are useless and must be deleted'],'If it misread the rule, the function and the tests can contain the same mistake, and a test can check nothing useful. Write a few examples yourself, from the request and not from the code.'))
q(Q('After a breakdown, the report says: "Cause: Karim published without testing." What is missing?',['What allowed it, and what will prevent it','The name of the manager who was on duty','The exact list of the people who complained','A promise by Karim to be more careful'],'Anyone could have done it on that day. Why was publishing possible without the tests? That is what can be changed. A report that accuses also teaches people to hide the next one.'),
  Q('The alert rings 40 times a day, and 39 times for nothing. What do you do?',['Keep the alerts that call for an action','Ring louder, so that nobody misses one','Add a second person to read the alerts','Switch off all the alerts for a few weeks'],'People stop looking, and the fortieth one passes unnoticed. An alert deserves to wake someone up if customers suffer and if something can be done. The rest goes into a report.'))
ok(.99**300,.049,.001);ok(110/5000,.022);ok(120/40000,.003);ok(.9**6,.531,.001)

case('White page at 2 pm',
 JC('A shop publishes at 2 pm. At 2:10 pm, customers write: "I click on Cart, nothing happens." The team, who opened the site after 2 pm, sees no problem. The reports:','''
error   module not loaded: cart-a1.js
v41     310 errors in 10 minutes
v42       0 errors
server  cart-a1.js deleted at 2:00 pm
''',[
  S('Who mostly has this problem?',['People whose page was open before 2 pm','People who arrived after 2 pm on a phone','People whose cart has too many products','Everybody, but the team does not see it'],'Only version 41 fails, and it asks for its own piece. The team has version 42: it cannot reproduce anything.'),
  S('What is the quickest repair?',['Put the files of version 41 back online','Ask the customers to empty their browser','Publish version 43, with a new cart in it','Remove version 42, as it causes the errors'],'The pages find their piece again at the next try: offer one, or a reload that keeps the cart. The two versions have different names of files: they live side by side without any trouble.'),
  S('How do you prevent it at the next release?',['Keep the files of the last few versions','Publish at night, when there are few visitors','Give the files the same name each time','Warn the customers one hour in advance'],'A tab can stay open for days, whatever the hour. In addition, a page that does not find a piece can propose to reload, only once.')],
 'The team sees the new site. The customers live in several versions.','text'),
 JC('A shop publishes at 2 pm and keeps all its old files. At 5 pm, one visitor in four still sees the old prices, even in a new tab:','''
index.html    max-age=86400
app-b2.js     max-age=31536000
visits v41    26%
visits v42    74%
''',[
  S('Why do they still have the old version in a new tab?',['Their browser may reuse index.html for a day','Their browser reuses app-b2.js for a year','Their tab was opened before the release','Their server has not received the release'],'86,400 seconds make 24 hours. The old page names the old files, which are still there: everything works, but with yesterday\'s prices.'),
  S('What do you correct for the next releases?',['index.html: check with the server each time','app-b2.js: a duration of one day as well','app-b2.js: check with the server each time','index.html: a duration of one full hour'],'no-cache for the page that names the others. The files with a code in their name can stay a year: new content, new name.'),
  S('Can you reach the browsers that already have the old page?',['Not really: they may reuse it for 24 hours','Yes, by publishing the page a second time','Yes, by deleting the old files from the server','Yes, by changing the duration on the server'],'They need not ask the server anything before the end of the duration, and a tab already open can stay old for longer. Deleting the old files would break their page. The server must check the prices on ordering, whatever the page shows.')],
 'The same complaint as in the first story, another cause: look at the durations and the versions.','text'))
ok(86400/3600,24)

case('Go back or not?',
 JC('A booking site. Release of version 18 at 10 am. It is 10:20 am. Version 18 does not change any stored data:','''
bookings refused    v17 0.2%   v18 6%
visits on v18       50%
cause               unknown
time to go back     3 minutes
''',[
  S('What do you do now?',['Go back to version 17 for everybody','Look for the cause during the next hour','Send all visitors to version 18, to compare','Correct version 18 directly in production'],'Thirty times more refusals, a known way back, no data at risk. The search for the cause can wait three minutes, customers cannot.'),
  S('It is 10:25 am, all are on version 17 and refusals are back to 0.2%. What next?',['Reproduce the fault from the reports collected','Publish version 18 again, to check the figures','Close the subject, as customers are served','Delete version 18 and all of its changes'],'The harm has stopped, the clues remain: page, browser, last action. Look for what these 6% have in common.'),
  S('The cause: phones set to a language with a comma in prices. What do you add?',['A test with this setting, and a slower start','A message asking to change the language','A longer meeting before each one of the releases','A rule: nothing is published before noon'],'The test prevents this fault. Opening to 5%, then to 50%, limits the next one, which will be different.')],
 'Undo when it is quick and safe. Understand afterwards.','text'),
 JC('A booking site. Version 18 has been open to all since 8 am. It is 10:20 am:','''
bookings refused   v17 0.2%   v18 3%
new format         4,100 bookings
v17 reads it       no
v18, old page      reads, saves both
new page           behind a switch
''',[
  S('What would going back to version 17 do?',['It would make 4,100 bookings unreadable','It would cancel the refusals without harm','It would convert the new bookings back','It would only take a little more time'],'Version 17 does not know this format. The remedy would hurt more people than the illness.'),
  S('What do you do then?',['Turn off the new page, and keep version 18','Go back to 17, then repair the 4,100 by hand','Leave everything as it is until the evening','Delete the 4,100 bookings, then go back to 17'],'The switch withdraws the suspect page without touching the format. Check that it has reached visitors, then that refusals go down. If they do not, look for another cause.'),
  S('What should have been done before releasing?',['A version that reads both formats, first','A copy of the site for these customers','A test of version 17 on an older phone','A release on Friday, with fewer visitors'],'First read both, and save them without losing a field; write the new one later. Each step can then be cancelled.')],
 'Going back is a promise to be checked before leaving, not on the day of the fire.','text'))
ok(6/.2,30)

case('One percent of visitors',
 JC('A new payment page is opened to 1% of visitors. After one hour, with at most one payment attempt per visit:','''
            visits  attempts  failures
old page    19,800       990         5
new page       200        10         0
''',[
  S('"No failure: we can open it to all." What do you answer?',['10 payments are too few to conclude','Right: 0 is better than 5 failures','Wrong: the new page sells much less','Right, provided it is done at night'],'With the rate of the old page, 5 in 990, we would expect 0.05 failure in 10 payments. Zero is what a good page would show, and very often a bad one too.'),
  S('What do you decide?',['Open to 10%, with a number of payments fixed','Open to 100%, while watching the failures','Go back to 0%, since nothing can be proved','Stay at 1% until a first failure appears'],'More visitors give an answer sooner. Write before starting: after so many payments, and under such a rate, we continue. Otherwise the result will decide the rule.'),
  S('What else do you compare, besides failures?',['The share of visits that end in a payment','The number of visits received by each page','The number of lines of code on each page','The opinion of the team about both pages'],'A button that nobody finds causes no failure at all. Here it is about 5% for both, but 10 payments do not prove much either.')],
 'A small trial protects visitors. It does not yet prove anything.','text'),
 JC('A new payment page is opened to 10% of visitors, chosen by the team: the customers of the mobile application. After one day:','''
              payments  failures
old page        18,000       90
new page         2,000       30
''',[
  S('What are the failure rates?',['0.5% and 1.5%','90% and 30%','5% and 15%','0.05% and 0.15%'],'90 / 18,000 and 30 / 2,000. Three times more, on enough payments for chance to be an unlikely explanation.'),
  S('Is the new page the cause?',['Not certain: mobiles may fail more anyway','Yes: three times more cannot be otherwise','No: it has three times fewer failures in all','Yes: it is the only thing that has changed'],'The two groups differ in two ways: the page and the device. Before the trial, what was the rate on mobiles with the old page?'),
  S('The old page had 1.4% of failures on mobiles. What do you do?',['Continue, with visitors drawn at random','Withdraw the page: 1.5% is above 1.4%','Open it to all: the page has been proved','Give the old page to computers for ever'],'1.4 and 1.5 are too close to say. Drawing at random, at the same time, makes the groups comparable. Chance still creates small gaps: with enough payments, a clear one will point to the page.')],
 'Compare people who are alike, or you will be comparing people.','text'))
ok(10*5/990,.05,.001);ok(90/18000,.005);ok(30/2000,.015)

OLD='''
const load = text => {
  const d = JSON.parse(text)
  return d.items.length
}
console.log(load(
  '{"v":1,"cart":["hat"]}'))
'''
case('The cart of last year',
 JC('A customer comes back after a year. Their cart was saved in format 1, with cart. The present code expects format 2, with items:',OLD,[
  S('What happens on opening the site?',['An error: items does not exist','The number 1 is displayed','The number 0 is displayed','undefined is displayed'],'d.items is undefined, and reading its length fails. New visitors never see this fault, nor does the team.'),
  S('What do you correct?',['Convert format 1 into 2 before using it','Catch the error, and display an empty cart','Ask the customer to empty their browser','Write items in place of cart on the server'],'The number v says what to do: if it is 1, cart becomes items. Displaying an empty cart would lose the customer\'s choice without telling them.'),
  S('How do you check it?',['With a real cart of each old format','With a new cart, created by the new code','With an empty cart, the simplest of all','With the cart of the person who wrote it'],'Keep an example of each format in the tests, for as long as they exist at the visitors. The old one can come back in two years.')],
 'The storage of visitors is an archive that you do not control.'),
 JC('Two tabs are open. The left one dates from yesterday, the right one from today. Both use the same storage:','''
// yesterday's tab
const save1 = c =>
  localStorage.cart =
    JSON.stringify({ v: 1, cart: c })
// today's tab
const save2 = i =>
  localStorage.cart =
    JSON.stringify({ v: 2, items: i })
save2(["hat", "bag"])
save1(["hat"])
console.log(localStorage.cart)
''',[
  S('What remains in the storage?',['The cart of yesterday\'s tab, in format 1','The cart of today\'s tab, in format 2','Both carts, one after the other','A mixture, with cart and items'],'The last one to write wins, even with the oldest code. The bag has disappeared, and the format has gone backwards.'),
  S('What can today\'s code do about it?',['Use another key, and read the old one once','Delete the old key at each second','Write twice in a row, to be the last','Forbid customers to open two tabs'],'cart2 is not touched by the old tab. The new code starts from the old key if cart2 does not exist yet. What the old tab adds later stays apart.'),
  S('And yesterday\'s tab, which knows nothing of all this?',['It lives on its own until it is reloaded','It will find cart2 and convert it by itself','It will be closed by the browser at midnight','It must be blocked by an error message'],'Its code will not change any more: it is today\'s code that has to be careful. Propose a reload there. If the cart really matters, it is kept by the server, which can merge, or refuse an old version.')],
 'Old code goes on writing. Plan for it when you change a format.'))
js('panier ancien',OLD,'Uncaught TypeError')
js('deux onglets',X[-1]['variants'][0]['code']['src'],'{"v":1,"cart":["hat"]}',pre='localStorage.clear()')

case('Rewrite everything?',
 JC('An online shop, 9 years old. The new manager wants to rewrite everything in 6 months, "because the code is old":','''
code             61,000 lines
tests            few
orders per day   2,300
slow to change   delivery, promotions
rarely touched   the other 80%
''',[
  S('What do you answer first?',['Which problem do we want to solve?','In which framework do we rewrite it?','How many more developers do we hire?','Which day do we switch off the old one?'],'Age is not a problem. "Each promotion takes three weeks" is one, and it points to a precise place.'),
  S('What do you propose?',['Replace delivery and promotions, one by one','Rewrite the 80% that nobody ever touches','Rewrite everything, with a team kept apart','Change nothing, as orders are still coming'],'The effort goes where change is expensive. The part that sleeps works, and brings in 2,300 orders a day without asking for anything.'),
  S('How do you start with promotions, without tests?',['Record what the present code answers','Rewrite them, then compare from memory','Ask customers for the rules they know','Delete the promotions that seem useless'],'Collect real cases and their results. The new code must give the same ones; each difference is examined: forgotten rule, or old mistake? Then switch over gradually.')],
 'We do not replace old code. We replace what prevents us from moving forward.','text'),
 JC('A shop uses a small module that prints labels. The situation:','''
code            400 lines, 1 screen
needs           a server version no
                longer supported
examples        1,200 labels kept
next change     new carrier, March
''',[
  S('Rewrite this module in one go: is it reasonable?',['Yes: it is small, with known results','No: a complete rewrite is a mistake','No: it should first be cut into 10','Yes: all old code must be rewritten'],'The arguments against large rewrites do not apply here: 400 lines, a real reason, and 1,200 examples to compare with.'),
  S('How do you check that the new one does the same work?',['It gives the same 1,200 labels','It has far fewer lines of code','It was written by a senior person','It prints a first label correctly'],'Compare them automatically. If three differ, look at each one: the old one could also be wrong, but the choice must be made with open eyes.'),
  S('How do you put it into service?',['Both for a week, comparing the labels','The old one is deleted first, to be clear','On the day when the carrier changes, in March','For all, on the evening it is finished'],'The old one goes on printing, the new one works in silence and the differences are noted. Changing the carrier at the same time would mix up two causes.')],
 'The size, the reason and the proof decide, not a principle.','text'))

AI='''
function total(items, code) {
  let t = 0
  for (const i of items)
    t += i.price * i.qty
  if (code === "TEN") t = t * 0.9
  return t.toFixed(2)
}
console.log(total(
  [{ price: 5, qty: 2 }], "TEN") + 1)
'''
case('Written in one minute',
 JC('The request: "Total of the cart, 10% off with the code TEN, except for gift cards." An AI proposes this, with three green tests:',AI,[
  S('What does this code print?',['9.001','10','9','9.01'],'toFixed gives a text: "9.00" followed by 1. The function displays well, but whoever wants to calculate with its result gets a surprise.'),
  S('What is missing with regard to the request?',['The exception for gift cards','The discount of 10% itself','The quantity of each article','The code that gives the discount'],'The discount applies to the whole cart. The three tests did not see it: either they forget gift cards, or they expect the wrong total. It is by rereading the request that we see it.'),
  S('What do you do with this proposal?',['Add your own examples, then correct it','Publish it, as its three tests are green','Throw it away: an AI cannot calculate','Ask the AI whether it is sure of its work'],'A gift card alone, a mixed cart, a wrong code, an empty cart. With these examples, you or the AI can correct it, and the proof remains for the next change.')],
 'The AI saves time on writing. The meaning of the request remains your work.'),
 JC('A developer proposes a change written with an AI: 1,900 lines, 34 files, "cleaning up and correcting the login". One extract:','''
// before
if (user.role === "admin") open()
// after
if (user.role = "admin") open()
''',[
  S('What does the line "after" do?',['It opens to everybody','It opens to administrators only','It opens to nobody at all','It stops with an error'],'A single = gives the value "admin" to role, and the condition is true. The real protection must be on the server, but this screen has just lost its own.'),
  S('What do you ask for, faced with 1,900 lines?',['Several small changes, the login set apart','A second AI, which will reread the whole lot','A list of the 34 files in alphabetical order','More time, in order to read everything at once'],'Nobody rereads 1,900 lines with care. The correction of the login, alone, is read in five minutes. The tidying up can wait, and be cancelled separately.'),
  S('The developer says: "The AI wrote it, not me." What do you answer?',['Whoever proposes it must be able to explain it','Then it is the AI that must answer for it','Then it must not be put into service at all','Then the reviewer becomes responsible for it'],'The tool changes, the responsibility does not. If a part cannot be explained by the person proposing it, it is not ready.')],
 'The speed of writing moves the work to the rereading: keep it possible.'))
js('total IA',AI,'9.001')
js('égal simple','const open=()=>console.log("open");const user={role:"guest"};if (user.role = "admin") open()','open')
if __name__=='__main__':
    measure()
    done('js-live-1','js-pro','Keeping a site alive in production','Expert level, beyond JavaScript alone: old versions still open, errors at visitors, gradual release, going back, old data, dependencies, old code and code written by an AI','js','js-w4','web-expert')
