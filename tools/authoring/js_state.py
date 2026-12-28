from jslib import *
card('one-owner-per-value','One owner per value','For each piece of information, name the place that is right when two disagree: the server for an order, the address for a filter, the field for what is being typed. Everything else is a copy, to be renewed or calculated. Two owners end up contradicting each other, and nobody knows which to repair.','Cart of 3 items, total stored for 2: which one is right?','Naming the place that decides when two versions of the same information differ.')
card('states-that-cannot-exist','States that cannot exist','Three independent yes-or-no variables, loading, failed, ready, make eight combinations: for a screen with three states, five are absurd. Use a single status with a short list of values, and keep apart what may accompany it, such as the last known data.','loading and failed both true: what should be displayed?','Describing a screen with one status rather than a handful of switches.')
card('address-that-remembers','Address that remembers','Filter, page, sort, open tab: what someone would like to share, refresh or find again belongs in the address. Add an entry to the history for a real step, replace the current one for a detail. Nothing private in it: addresses are copied, saved and sent on.','?color=red&page=2: refreshing gives the same list.','Placing in the link what must survive refreshing and sharing.')
card('latest-question-wins','Latest question wins','Two requests leave in order and may come back in disorder. If each answer is displayed as it arrives, the slowest one wins, not the most recent. Number the requests, or cancel the previous one, and ignore any answer that no longer matches the present question.','"par" arrives after "paris" and replaces its results.','Discarding an answer that corresponds to an earlier request.')
card('cancelling-is-not-undoing','Cancelling is not undoing','Aborting a request stops the wait in the browser. The server may already have received it, and finished the work. For a reading, it does not matter. For a writing, the result is unknown: ask for the state before announcing that nothing happened. A deadline has the same limit.','Payment aborted after 5 seconds: perhaps accepted.','Knowing that giving up waiting does not stop what has begun elsewhere.')
card('shown-before-certain','Shown before certain','Displaying the result before the server agrees makes an application feel immediate. Reserve this for actions which almost never fail and are easily reversed: a favourite, a tick, an order in a list. For a payment or the last seat, show that it is in progress, and wait.','The star lights up at once; "Paid" waits for the answer.','Anticipating success only where a failure would be rare and harmless.')
card('going-back-without-erasing','Going back without erasing','When an anticipated change is refused, putting back a photo of the previous state also erases what happened since. Cancel only the refused action: remove it from the pending changes, then recalculate from the latest data, without counting an action twice. Say what was refused.','Like refused: 12 becomes 11, not the 10 from the start.','Withdrawing one refused change while keeping the others made since.')
card('age-of-a-copy','Age of a copy','Any data displayed has an age. The right question is not "is it up to date?" but "from what age would a decision be wrong?". A few seconds for a stock, a day for a list of countries. Show the time when it matters, and read again when the person comes back to the tab.','"Updated at 14:02", in front of an hour-old rate.','Setting how old information may be according to what people decide with it.')
card('what-must-be-read-again','What must be read again','A change makes other copies wrong: the list, the counter, the menu, the search. After each writing, list what depended on it, then update it or read it again. Take the value returned by the server rather than reading at once: a second database may be slightly behind.','Project renamed: title correct, side menu still old.','Finding all the displays that a modification has made out of date.')
card('tab-that-tells-the-others','Tab that tells the others','Each tab has its own memory. A storage event warns the other tabs of the site when a value of localStorage changes, but not the one that wrote. BroadcastChannel sends messages to the others. A message can be missed: on returning to a tab, check again rather than trusting it.','Logout in one tab: the others clear the screen too.','Letting several windows of the same site know that something has changed.')
card('two-tabs-one-notebook','Two tabs, one notebook','Two tabs read the same object in localStorage, each changes one line and writes everything back. The second erases the work of the first, without any error. Use one key per setting, or a database with transactions. Reading again just before writing reduces the risk, without removing it.','Dark theme chosen here, large text there: one of them disappears.','Avoiding that a window rewrites a shared object with its old copy.')
card('a-single-tab-at-work','A single tab at work','Ten tabs open: must the same synchronization run ten times? navigator.locks gives a name to a job, and lets one tab at a time do it. The lock is given back when the job ends or the tab closes. It covers one browser on one device: elsewhere, the server decides.','locks.request("sync", ...): the others wait or give up.','Reserving a job for one window while the others stand by.')
card('version-in-hand','Version in hand','With each reading, the server gives a version, often an ETag. When writing, send it back with If-Match: if the data has changed since, the server refuses with 412 instead of erasing. The rest is a human choice: merge what does not overlap, show the two versions otherwise.','Version 7 read, version 8 in place: refused, nothing is lost.','Letting the server detect that a change was prepared on an old basis.')
card('connected-is-not-reachable','Connected is not reachable','navigator.onLine says that there is a network, not that your server answers: hotel wifi, tunnel, breakdown. Use it as a clue for a message, never as a permission to send. The only proof is an answer received within a deadline. So prepare for failure at each request.','onLine is true, and nothing gets through the wifi page.','Checking real access to the server and not only the presence of a network.')
card('queue-on-the-device','Queue on the device','Without a network, keep each action in a queue stored on the device, with an identifier created there. On return, send them in order, the dependent ones after those they need. Keep aside what the server refuses, visibly. The network may be cut again halfway through.','Create a report, add a photo, close it: three actions, in that order.','Storing actions done offline to replay them properly later.')
card('failure-worth-repeating','Failure worth repeating','Try again when the cause can pass: cut, overload, 503, 429 after the delay requested. A refusal such as 400, 403 or 422 will not change by itself. Repeat in one place only: three layers that each try three times make 27 requests. And only if doing it twice does no harm.','422 "date missing": correct it, do not send it again.','Distinguishing temporary breakdowns from refusals that will not change.')
card('some-of-it-worked','Some of it worked','A page made of six sources will often have five of them. Display what has arrived, and say what is missing, in its place, with a way to try again. The worst answer is an invented value: a 0 that means "unknown" leads to a wrong decision.','"Balance unavailable", rather than "Balance: 0".','Showing the available parts while announcing honestly the missing ones.')
card('storage-that-can-refuse','Storage that can refuse','localStorage can be full, blocked by a setting, or emptied by the person or the browser. It only keeps text: after a passage through JSON, a date is a text, and a field worth undefined has disappeared. Surround the writing with a try, check what you read, and keep important work elsewhere too.','QuotaExceededError: say so, and do not display "Saved".','Expecting local saving to fail, to be erased or to change the data.')
card('last-moment-to-save','Last moment to save','On a phone, people change application, then the system closes the page without a word. beforeunload often does not arrive. The last reliable signal is visibilitychange, when the page becomes hidden, but a save can fail even there. Better still: save at each pause and regularly.','Call received, browser closed: the text is still there.','Saving regularly and when the page leaves the screen, before it is too late.')
card('screen-has-no-authority','The screen has no authority','Everything in the browser can be read and modified by the person who holds it: price, role, hidden button, local data. The page helps, the server decides, at each request. The reverse also matters: on logout, erase or separate the local data, for the next person on this computer.','role = "admin" typed in the console: nothing should happen.','Checking rights and amounts where the visitor cannot change them.')

W_='const wait=ms=>new Promise(r=>setTimeout(r,ms));'
q(J('The total was stored when the cart was opened. What does this print?','''
const cart = {
  items: [10, 5],
  total: 15
}
cart.items.push(20)
console.log(cart.total)
''',['15','35','20','undefined'],'The total is a copy that nobody has renewed. Calculate it from the items when it is displayed: it can then no longer contradict them.'),
  J('The list is renewed after a change of name. What does the detail panel display?','''
let list = [{ id: 1, name: "Old" }]
const selected = list[0]
list = list.map(
  x => ({ ...x, name: "New" }))
console.log(selected.name)
''',['Old','New','undefined','An error: list has changed'],'selected has kept the former object. Remember the id of the selected item, then look it up in the list: there is only one owner left for the name.'))
q(Q('A screen is in one of three states, but the code uses three independent yes-or-no variables: loading, failed, ready. How many combinations can they form?',['8, of which only 3 have a meaning','3, one for each of the variables','6, as each one has two values','4, by counting the empty screen'],'2 × 2 × 2. Each forgotten combination is a possible strange screen. A single status with "loading", "failed" or "ready" leaves only the cases that you have planned.'),
  Q('Refreshing a list of articles fails because of the network, but the old list is still in memory. What do you display?',['The old list, and a clear warning','A full page error, without the list','The old list, without saying anything','An empty list, waiting for the next one'],'Failing to refresh does not make the data useless. The status says "failed", and the last known data stay beside it, with their age.'))
q(Q('A customer filters red shoes, size 41, and sends the link to a friend. The friend sees all the shoes. What is missing?',['The filters in the address of the page','The filters in the localStorage of the site','A cookie shared between both of them','An account in common on the website'],'What is stored in one browser stays there. In the address, the filters survive refreshing, sharing and the Back button.'),
  Q('Each letter typed at the end of a search adds an entry to the history, and the field follows the address. What does the Back button do?',['It removes one letter at a time','It goes back to the page before','It empties the field all at once','It does nothing until the last letter'],'Ten letters, ten steps back. Use replaceState while typing, and pushState for a step that the person would recognize as one.'))
SR='''
let shown = ""
async function search(q, ms) {
  await wait(ms)
  shown = q
}
search("par", 60)
search("paris", 10)
'''
q(J('wait(ms) waits for exactly ms milliseconds. What is shown worth in the end?',SR,['par','paris','par, then paris','nothing'],'The first question had the slowest answer: it arrives last and wins. On a fast network, this defect almost never appears during tests.',pre=W_,expr='shown',wait=150),
  J('Each search has a number. wait(ms) waits for exactly ms milliseconds. What is shown worth in the end?','''
let last = 0, shown = ""
async function search(q, ms) {
  const me = ++last
  await wait(ms)
  if (me === last) shown = q
}
search("par", 60)
search("paris", 10)
''',['paris','par','paris, then par','nothing'],'When "par" arrives, last is already 2: this answer no longer matches the present question. It is ignored, however late it is.',pre=W_,expr='shown',wait=150))
q(Q('An order is sent, then the code calls abort() after 5 seconds without an answer. What do we know?',['The order may have been recorded','The order has been cancelled by abort','The server has erased this request','The order will be sent again later'],'abort() stops the browser from waiting. If the server had received the request, it may have finished the work. Ask it for the state of this order.'),
  J('A deadline is set on a request. When it is exceeded, what is the name of the error?','''
const s = AbortSignal.timeout(20)
s.onabort = () =>
  console.log(s.reason.name)
''',['TimeoutError','AbortError','NetworkError','undefined'],'By default, a voluntary cancellation gives AbortError. The difference is useful: "it is too long" deserves a message, "the person typed something else" does not.',wait=120))
q(Q('For which action can the result be displayed before the answer of the server?',['Adding an article to the favourites','Paying for the content of the cart','Reserving the last seat on a train','Deleting an account for good'],'It rarely fails and is easily reversed. For the three others, announcing success too early would lead people to leave, or to believe something false.'),
  Q('The star of a favourite lit up at once, then the server refused. What does the page do?',['It turns it off again, and says so','It leaves it on, to avoid confusion','It turns it off again, without a word','It empties the list of all favourites'],'A silent return looks like a defect: the person clicks again. Say what was not saved, and offer to try again if the cause can pass.'))
q(J('Ana likes a post, then somebody else does. The server refuses the like of Ana. What is the counter worth?','''
let likes = 10
const before = likes
likes++ // Ana, not yet confirmed
likes++ // someone else, live
likes = before // Ana is refused
''',['10: the other like is lost as well','11: only the like of Ana is removed','12: nothing has been removed from it','9: both of the likes are removed'],'The photo of the start knows nothing of what followed. The right value was 11.',want=10,expr='likes'),
  J('Two likes, and the one of Ana is refused. What is the counter worth?','''
let likes = 10
likes++ // Ana, not yet confirmed
likes++ // someone else, live
likes-- // Ana is refused
''',['11: only the like of Ana is removed','10: the counter returns to the start','12: a refusal does not change it','9: both of the likes are removed'],'We undo the refused action, not the time that has passed. For richer data, keep the pending changes apart and apply them on top of the latest version received.',want=11,expr='likes'))
q(Q('A dashboard has stayed in a hidden tab for two hours. The person comes back to it. What is the best reflex?',['Read again on return, show the time','Read again each second while hidden','Leave the figures without any mention','Close the page after half an hour'],'The person sees at once what they had, with its age, then the fresh figures. Reading all the time for nobody would tire the server and the battery.'),
  Q('2,000 people leave a page open that reads the data again every second. How many requests in one hour?',['7.2 million','120,000','2,000','72 million'],'2,000 × 3,600. Ask first from what age the decision would be wrong. Every 30 seconds, the same page makes 240,000 requests.'))
q(Q('A project is renamed, and the server confirms it. The title changes, the side menu keeps the old name. What was forgotten?',['Finding every copy of this name','Sending the new name to the server','Emptying the images from the cache','Asking for a confirmation beforehand'],'The writing succeeded. But the menu, the search and the recent items had their own copy. After each change, list what depended on it.'),
  Q('Just after a successful change, the page reads the data again and receives the old value. What is likely?',['It read a copy that is a little late','The server refused without saying so','The change is made only once a day','JavaScript reversed the two requests'],'Many systems read from copies of the database that follow with a delay. Use the value returned by the writing itself, or ask to read from the main database.'))
q(J('What does this page print?','''
addEventListener("storage",
  () => console.log("changed"))
localStorage.setItem(
  "theme", String(Math.random()))
console.log("end")
''',['end','changed, end','end, changed','changed'],'The event is for the other pages of the site, not for the one that writes. This one must update its own display itself.',wait=250),
  JV('Two tabs show the same page, with this code. The first one changes a value in localStorage. Which one is warned?','''
addEventListener("storage",
  e => apply(e.newValue))
''',['The second one only','The first one only','Both of the tabs','Neither of the two'],'The one that writes already knows. Writing the same value again would warn nobody. Test with two real tabs: with a single one, you would believe that the code does not work.'))
js('storage dans une autre page','','changed',pre='const f=document.createElement("iframe");document.body.append(f);addEventListener("storage",e=>{if(e.key=="t2")console.log("changed")});f.contentWindow.addEventListener("storage",e=>{if(e.key=="t2")console.log("écrivain")});f.contentWindow.localStorage.setItem("t2",String(Math.random()))',wait=300)
q(J('a and b are the copies of two tabs. What is the theme in the end?','''
let saved = '{"theme":"light"}'
const a = JSON.parse(saved)
const b = JSON.parse(saved)
a.theme = "dark"
b.size = "large"
saved = JSON.stringify(a)
saved = JSON.stringify(b)
console.log(JSON.parse(saved).theme)
''',['light','dark','undefined','large'],'Tab b wrote its whole copy, old theme included. It never touched the theme, and yet it erased the choice.'),
  Q('Two tabs save their settings in the same object, and choices disappear. What is the simplest repair?',['One key per setting','A larger object for all','A save every second','A longer name for the key'],'Each tab then only writes what it has changed. For linked data, such as a cart, use a lock or the transactions of IndexedDB. Reading again just before writing only reduces the risk: localStorage promises no lock between tabs.'))
LK='''
navigator.locks.request("%s",
  async () => {
    console.log("1 in")
    await wait(40)
    console.log("1 out")
  })
'''
q(J('Two parts of a page ask for the same lock, one after the other. wait(40) waits for 40 ms. What is printed?',LK%'sync'+'''navigator.locks.request("sync",
  () => console.log("2 in"))
''',['1 in, 1 out, 2 in','1 in, 2 in, 1 out','2 in, 1 in, 1 out','1 in, 1 out'],'The second waits for the first to give the lock back, then has its turn. A lock is also given back if the tab closes, which a mark in localStorage would not do.',pre=W_,wait=250),
  J('The second request does not want to wait. wait(40) waits for 40 ms. What is printed?',LK%'sync2'+'''navigator.locks.request("sync2",
  { ifAvailable: true },
  l => console.log(l ? "2 in" : "no"))
''',['1 in, no, 1 out','1 in, 1 out, 2 in','no, 1 in, 1 out','1 in, 2 in, 1 out'],'With ifAvailable, a busy lock gives null instead of a wait. Practical when the work is useless twice: another tab is already doing it.',pre=W_,wait=250))
q(Q('You send a change with If-Match and the server answers 412. The document still exists. What is the usual meaning?',['The data has changed since your reading','The data that you send is badly written','You do not have the right to change it','The server is overloaded for the moment'],'Your change was prepared on an old version. Nothing has been erased. Read the present version again, then decide with the person what to keep.'),
  Q('After a 412, a colleague proposes sending again without If-Match, "because it works". What do you say?',['It could erase the work of someone else','It is the method provided by the standard','It is slower, but gives the same result','It only works with small quantities'],'The refusal was protecting something. If the two changes concern different fields, merge them and send with the new version. Otherwise, show both.'))
q(Q('navigator.onLine is true, but nothing is loading. Is it a contradiction?',['No: a network is not your server','Yes: the browser has got it wrong','No: true means that it is offline','Yes: the property is only for phones'],'Wifi without Internet, tunnel, breakdown of your server: a network exists, and nothing gets through. The value false is more informative: there is probably no point in insisting.'),
  Q('What proves that the server can be reached now?',['An answer from it, within a deadline','The wifi symbol at the top of the screen','The value true given by navigator.onLine','A successful request on the day before'],'Even this proof only holds for that moment. The code must therefore handle failure at each sending, and not only after a prior check.'))
q(Q('Offline: a task is created, renamed, then closed. On return, the three requests are sent at the same time. What is the risk?',['Renaming a task that does not exist yet','Sending three times the same creation','Losing the connection because of the weight','Closing all the other tasks on the list'],'Together, they may arrive in any order. Send them one after the other, or group the actions in a single request that the server applies in order.'),
  Q('At the end of 2026, Firefox and Safari do not offer Background Sync. What do you plan for the actions waiting?',['Sending them when the page opens again','Refusing any action without a network','Keeping the page open during the night','Asking for a different browser at work'],'The queue is stored on the device, and is sent on the next opening, or when the network returns if the page is open. Say how many actions are still waiting.'))
q(Q('A page reads a list. Which failure is worth trying again without the person doing anything?',['503, after the delay requested','422, with the same missing date','403, with the same account','400, with the same content'],'Overload can pass. The three others are refusals: as long as nothing changes, the same request will receive the same answer. For a writing, check first that doing it twice does no harm.'),
  Q('The page tries 3 times, the gateway tries 3 times each time, the service 3 times as well. How many attempts reach the database at worst?',['27','9','3','12'],'3 × 3 × 3. On a day of breakdown, these repetitions prevent it from recovering. Choose one layer that repeats, and leave the others to report the failure.'))
q(Q('A page gathers six sources. The weather one fails. What do you display?',['Five blocks, and a note in the sixth','An error page, with a button to reload','Nothing, until all six have arrived','Six blocks, with the weather invented'],'The breakdown of a detail must not hide the rest. The note says what is missing, and the button to try again only concerns this block.'),
  J('The delivery fee could not be loaded. What does the page announce?','''
const fee = undefined // failed
const total = 40 + (fee ?? 0)
console.log("Total: " + total)
''',['Total: 40, as if delivery were free','Total: 40, with a warning about the fee','Total: NaN, which stops the order','Total: undefined, which is honest'],'?? 0 turned a breakdown into a gift. Unknown is not zero: write "Delivery: to be confirmed" and prevent the payment as long as the amount is not known.',want='Total: 40'))
q(J('Storage is allowed, and 20 million characters exceed its limit. What does this print?','''
try {
  localStorage.setItem("draft",
    "x".repeat(20_000_000))
  console.log("Saved")
} catch (e) {
  console.log(e.name)
}
''',['QuotaExceededError','Saved','StorageFullError','SyntaxError'],'The limit is a few megabytes per site. Without a try, the function stops there, and the person loses what followed. IndexedDB accepts much more, but can refuse as well.'),
  J('An object is saved as JSON, then read again. What does this print?','''
const d = {
  day: new Date(0), note: undefined }
const r = JSON.parse(
  JSON.stringify(d))
console.log(typeof r.day, "note" in r)
''',['string false','object true','object false','string true'],'The date has become a text, and the note has disappeared. On reading, rebuild the dates and check that the fields are there, before the rest of the code counts on them.'))
q(Q('On a phone, someone writes, switches to another application, and the system closes the browser. Which event could still save the text?',['visibilitychange, when the page is hidden','beforeunload, when the page is destroyed','unload, once the browser has been closed','online, when the phone finds a network'],'It is the last one that can reasonably be counted on. On phones, the two following ones often do not arrive. online has nothing to do with closing.'),
  Q('When should you ask "Leave the site? Changes may be lost"?',['Only when something is not yet saved','Each time that someone leaves a page','Only on the pages with a long form','Never: browsers have forbidden it'],'Shown without a reason, it is no longer read. Add the beforeunload listener when there is unsaved work, remove it afterwards. And save, so that you hardly ever need it.'))
q(Q('In an application, "Saved" means that the server has the text. The page writes it as soon as Enter is pressed, and the network is cut. What is the problem?',['The person leaves, reassured by mistake','The message is displayed too quickly to read','The word is less precise than "Recorded"','The server receives the text a second time'],'Three honest messages: "Saving", "Saved on this device", "Saved". Each one says how far the work has gone, and the person knows whether they can leave.'),
  Q('A text is saved on the device but not yet on the server. What does the page say?',['"Saved on this device only for now"','"Saved": the detail would cause worry','"Error": the server has not answered','Nothing, until the server has answered'],'If the device is lost, so is the text. The person who knows this can wait two minutes before closing the lid. A detail that changes a decision must be said.'))
q(Q('Someone types role = "admin" in the console, and the button "Delete all" appears. What should a click on it do?',['Nothing: the server refuses the request','Delete everything: the role is correct','Nothing: the button has no color yet','Delete, but only after a confirmation'],'Hiding a button is a courtesy, not a protection. The server knows the role of the account, and checks it at each request, wherever it comes from.'),
  Q('On a library computer, a person logs out. The next one finds their drafts. What was forgotten?',['Erasing the local data on logout','Choosing a longer password at work','Removing the login page from the cache','Asking for the name of the next person'],'The session was closed, the local copies were not. Link each piece of data to an account, and erase it on logout, after dealing with what is still waiting: once the session is closed, it can no longer be sent.'))
q(Q('To avoid deletions by mistake, what helps more than "Are you sure?"',['A button to undo, for a few seconds','A second question, written in capitals','A red button instead of a grey one','A pause of 5 seconds before the click'],'By dint of answering yes, people no longer read. Undoing corrects the mistake once it has been seen. Keep the question for what really cannot be recovered.'),
  Q('The page waits 10 seconds before sending a deletion, to allow an undo. Nothing else keeps a trace of it. The tab is closed after 3 seconds. What happens?',['The deletion is never sent','The deletion is sent on closing','The browser finishes the 10 seconds','The server guesses the intention'],'The person thinks the document has been deleted. Better: send at once, and let the server keep it in a bin from which it can be restored.'))

FD_='const wait=ms=>new Promise(r=>setTimeout(r,ms));var input={value:""},list={textContent:""};'
case('The search that goes backwards',
 JC('A site for renting flats. Two requests leave: "par", then "paris" 100 ms later. The first answer takes 900 ms, the second 200 ms.','''
input.oninput = async () => {
  const r = await find(input.value)
  list.textContent = r
}
''',[
  S('What does the person see in the end?',['The results for "par"','The results for "paris"','A mixture of both lists','The list, without results'],'"paris" is displayed first, then the answer for "par" replaces it. The field says one thing, the list says another.'),
  S('A colleague waits for 300 ms without typing before sending a request. Is that enough?',['No: two answers can still cross','Yes: the requests are now spaced out','Yes, if the pause goes up to 500 ms','No: the pause blocks the answers'],'There are fewer requests, and fewer crossings. But two requests separated by one second can also come back in disorder on a poor network.'),
  S('What is the correction that does not depend on the network?',['Ignore an answer if the question changed','Wait for each answer before typing again','Ask the server to reply in the right order','Keep the longest list of the two received'],'Number the requests, and only display the answer to the last one. Comparing texts is not quite enough: people may come back to the same text. Cancelling the previous one also saves work, on condition that you handle the cancellation.')],
 'It is not the order of the answers that counts, but the question they answer.'),
 JC('The team now cancels the previous request. Since then, "Search failed" flashes at each letter.','''
let c
input.oninput = async () => {
  c?.abort()
  c = new AbortController()
  try {
    show(await find(c.signal))
  } catch {
    show("Search failed")
  }
}
''',[
  S('Where does the message come from?',['The cancellation also goes through catch','The server refuses requests that are short','abort() stops the new request as well','find has forgotten to return the results'],'A cancelled request ends with an error. catch does not distinguish between a breakdown and what the code decided itself.'),
  S('What do you change?',['Say nothing if the request was cancelled','Remove the catch, so as to see no errors','Display the message in a paler shade of red','Cancel only after three letters are typed'],'Keep the controller of each request in its own constant: c already names the next one. If the signal of this request is aborted, leave without a message. Without any catch, a real failure would stay invisible for the person.'),
  S('The network really fails. The old results are on the screen. What do you do?',['Keep them, say so, offer to try again','Erase them, and write "0 results"','Leave them, as if they were new','Reload the whole page without asking'],'"0 results" would be false: we do not know. Old results that are announced as such are better than nothing, provided they are not taken for the answer.')],
 'A cancellation that you wanted is not a failure to announce.'))
js('recherche A',X[-1]['code']['src'],'par',pre=FD_+'var find=async q=>{await wait(q=="par"?90:20);return q};',post='input.value="par";input.oninput();input.value="paris";input.oninput()',expr='list.textContent',wait=200)
js('recherche B',X[-1]['variants'][0]['code']['src'],'Search failed, ok',pre=FD_+'var show=x=>console.log(x),find=s=>new Promise((r,j)=>{s.onabort=()=>j(s.reason);setTimeout(()=>r("ok"),40)});',post='input.oninput();setTimeout(()=>input.oninput(),10)',wait=200)
js('recherche B corrigée',X[-1]['variants'][0]['code']['src'].replace('c = new','const m = c = new').replace('find(c.signal)','find(m.signal)').replace('catch {','catch { if (m.signal.aborted) return;'),'ok',pre=FD_+'var show=x=>console.log(x),find=s=>new Promise((r,j)=>{s.onabort=()=>j(s.reason);setTimeout(()=>r("ok"),40)});',post='input.oninput();setTimeout(()=>input.oninput(),10)',wait=200)

case('Two tabs, one customer',
 JC('A shop keeps the cart in the browser. A customer opens two tabs with an empty cart, adds shoes in the first, then a hat in the second.','''
const cart = JSON.parse(
  localStorage.cart ?? "[]")
function add(item) {
  cart.push(item)
  localStorage.cart =
    JSON.stringify(cart)
}
''',[
  S('What is in the saved cart?',['The hat only','The shoes and the hat','The shoes only','Nothing at all'],'The second tab had read the cart when it was empty. It adds the hat to its own copy and writes everything back, over the shoes.'),
  S('These clicks never fall at the same instant. What is the smallest correction?',['Read the storage again inside add','Forbid the opening of a second tab','Save the cart again every second','Replace localStorage with a cookie'],'Reading, adding and writing then follow one another. Two tabs working at the same instant could still collide: for a real guarantee, use a lock or a transaction.'),
  S('The customer continues on their phone, and finds an empty cart. What must change?',['The server becomes the owner of the cart','The phone must read the computer storage','The two devices must stay switched on','The cart must be sent by email each time'],'localStorage belongs to one browser. If the cart must follow the person, the server keeps it, and each device has only a copy.')],
 'Look for the owner of the data, then for all those who write to it.'),
 JC('A mailbox open in three tabs. The person logs out in one of them, and the server has already closed the session. So that the others clear the screen:','''
const ch = new BroadcastChannel("app")
ch.onmessage = e => {
  if (e.data === "logout") clear()
}
function logout() {
  ch.postMessage("logout")
}
''',[
  S('Which tabs call clear() after the click?',['The two others, not this one','The three tabs, all together','Only the one that was clicked','None: a server is needed here'],'A channel does not send the message back to the object which posted it. The clicked tab must therefore also clear its own screen.'),
  S('A tab missed the message. What still protects the mailbox?',['The server, which refuses the session','The name of the channel, kept secret','The screen saver of the computer','The tab, which will close by itself'],'The messages already displayed remain visible, but nothing more can be read or sent. The server must really have closed the session. When the tab comes back to the front, check it.'),
  S('One of the tabs contained a reply not yet sent. What does clear() do with it?',['Offer to keep it, tied to the account','Send it at once, so as to lose nothing','Leave it on the screen, for the next one','Erase it, as security comes before all'],'Sending it would be deciding in place of the person. The best is to save drafts on the server before closing the session. On a shared computer, warn, then erase the local copy. Leaving it displayed would show it to the next user.')],
 'Warning the other tabs is a comfort. Closing the session on the server is the protection.'))
js('panier A',X[-1]['code']['src'].replace('const cart','var cart'),'["hat"]',pre='delete localStorage.cart;var t=JSON.parse("[]")',post='const premier=[...cart];premier.push("shoes");localStorage.cart=JSON.stringify(premier);add("hat")',expr='localStorage.cart')
js('canal B',X[-1]['variants'][0]['code']['src'],'autre',pre='var clear=()=>OUT.push("soi")',post='const o=new BroadcastChannel("app");o.onmessage=()=>OUT.push("autre");logout()',wait=250)

case('The like that jumps',
 JC('A social network displays a like as soon as the click is made. A user reports that the counter jumps:','''
0.0 s   10    page loaded
1.0 s   11    click on Like
1.2 s   10    refresh (read at 0.9 s)
1.5 s   11    answer to the like
''',[
  S('Why does the counter fall back to 10 at 1.2 s?',['The refresh does not know of the like yet','The server refused the like, then agreed','Somebody else removed their like just then','The browser counted the click a second time'],'Its figure was read at 0.9 s, before the like. It is correct for the server, and replaces what the page had anticipated.'),
  S('How do you avoid this jump, while still answering the click at once?',['Add the pending like to each refresh','Stop the refreshing of the page for good','Show the like after 1.5 s, not at once','Hide the counter until the page is closed'],'Displayed value: latest one from the server, plus the actions still waiting. Give each action an identifier: as soon as the figure of the server includes the like, it leaves the waiting list. Otherwise it would be counted twice.'),
  S('The team wants to do the same everywhere. For which action do you refuse?',['"Transfer made" at the bank','"Read" on a message received','"Pinned" on a note in a list','"Hidden" on a proposed advert'],'A transfer can be refused, and the person acts according to the message. The three others can be corrected without consequence.')],
 'Anticipate the display, not the truth: keep the two apart.','text'),
 JC('A list of tasks: A, B, C. The person deletes A, then B. The server accepts B and refuses A.','''
let tasks = ["A", "B", "C"]
const before = tasks
tasks = tasks.filter(t => t !== "A")
tasks = tasks.filter(t => t !== "B")
// the server refuses A
tasks = before
''',[
  S('What does the list display?',['A, B and C','A and C','B and C','C only'],'before was photographed before both deletions. B comes back on the screen although it has really been deleted.'),
  S('What should the refusal of A do?',['Put A back, and nothing else','Put the whole list back as it was','Delete A again, until it works','Remove C, so as to be consistent'],'Each action is cancelled separately. In practice: a list from the server, and a list of deletions waiting, from which A is removed.'),
  S('A is back in the list. What does the person need to know?',['That A was not deleted, and why','That an error 409 has occurred','That the list has been refreshed','Nothing: they can see A again'],'"A cannot be deleted: Tom is working on it." Without a word, they will think that they misclicked, and start again.')],
 'With several actions waiting, a photo of the past is no longer a safe way back.'))
js('tâches B',X[-1]['variants'][0]['code']['src'],'A,B,C',expr='String(tasks)')

case('In the basement',
 JC('Awa inspects boilers with a tablet, often without a network. The application displays "Saved" after each report. The tablet is stolen in the evening:','''
report 1   sent
report 2   on the tablet only
report 3   on the tablet only
''',[
  S('What was wrong in the display?',['"Saved" did not say where it was','"Saved" should have been in red','The reports did not have a number','The time of saving was missing'],'Awa thought that the reports were at the office. "On this tablet only: 2" would have led to a stop near a network before going home.'),
  S('Another day, on return of the network: report 1 goes through, report 2 is refused (422), report 3, which does not depend on it, is waiting. What do you do?',['Put 2 aside, visibly, and send 3','Send 2 again until it goes through','Give up everything after the refusal','Delete 2, as the server refused it'],'The reports do not depend on one another, so 3 must not wait. Number 2 has to be corrected by Awa: keep it, with the reason. Deleting it would lose the work.'),
  S('A photo must be attached to a report created offline, which has no number yet. How do you link them?',['An identifier created on the tablet','The time at which the photo was taken','The number of the previous report plus 1','The name of the street of the building'],'crypto.randomUUID() gives an identifier with practically no risk of duplicates. If the server keeps it and checks it, it can recognize a report sent twice.')],
 'Offline, three questions: where is the work, in what order does it leave, what happens to refusals?','text'),
 JC('Awa and Tomas both change the report of the same boiler. The server checks the versions:','''
9:00   Awa reads version 4
9:10   Tomas reads version 4
9:20   Tomas saves: version 5
9:40   Awa saves, If-Match: "4"
''',[
  S('What does the server answer at 9:40?',['412: the version has changed','200: Awa read it first of all','404: version 4 no longer exists','503: two people at the same time'],'Awa started from version 4, and version 5 is in place. Without this check, the work of Tomas would have disappeared without anyone knowing.'),
  S('Tomas changed the pressure, Awa the comment. What do you propose?',['Keep both, then send with version 5','Keep the pressure, and drop the comment','Keep the comment, and drop the pressure','Create a second report for this boiler'],'The two changes do not touch each other. The page reads version 5 again, adds the comment, and sends with If-Match: "5". If someone was faster again, it starts over.'),
  S('Next time, both have changed the pressure: 1.2 and 2.1. Who decides?',['A person, who sees both values','The most recent one, automatically','The average of the two: 1.65','The first one in alphabetical order'],'On a boiler, a wrong value can be dangerous. The program knows that there is a conflict, not which value is true. Show who measured what, and when.')],
 'The server detects the conflict, the program merges what it can, people settle the rest.','text'))
js('identifiant local','','36',pre='console.log(crypto.randomUUID().length)')

case('Half a dashboard',
 JC('The home page of a bank loads three sources. The adverts have broken down: getAds() fails.','''
try {
  const [balance, cards, ads] =
    await Promise.all([
      getBalance(), getCards(),
      getAds()])
  show(balance, cards, ads)
} catch {
  showError()
}
''',[
  S('What do customers see?',['An error, without their balance','Balance and cards, without adverts','Balance only, as it comes first','An empty page, without a message'],'Promise.all fails as soon as one source fails. An advert has just hidden the accounts of all the customers.'),
  S('What do you change?',['Handle each source separately','Remove the catch around the calls','Load the adverts before the rest','Try Promise.all again ten times'],'A try and a deadline per block: each one displays its result or its own error as soon as it is known. Promise.allSettled also works, but waits for the slowest.'),
  S('This time, the balance does not arrive. What do you write in its place?',['"Balance unavailable", and try again','"0.00", until the figure has arrived','The balance of the last month, undated','Nothing, so as not to worry anyone'],'"0.00" could cause a panic or a wrong decision. An old amount with its date can help; without a date, it is a trap.')],
 'Divide the page by importance: a detail must not be able to bring down the essential.'),
 JC('The server of a dashboard slows down. The page has 4 blocks. Each one tries 3 times, and the gateway tries 3 times each time:','''
visitors                1,000
blocks per page             4
attempts by the page        3
attempts by the gateway     3
''',[
  S('How many requests can the server receive, instead of 4,000?',['36,000','12,000','24,000','4,000'],'1,000 × 4 × 3 × 3. The server was slow, it is now drowning. The repetitions meant to help prevent it from recovering.'),
  S('What do you do first?',['Reduce the attempts, and space them out','Add a fourth attempt, for more safety','Ask the visitors to refresh the page','Shorten the deadline before each attempt'],'One layer that repeats, a growing delay with some randomness, and respect for Retry-After if the server gives it. A shorter deadline would create still more attempts.'),
  S('The page still has recent figures. What does it display in the meantime?',['The latest figures, with their time','The latest figures, as if they were new','A wheel that turns until the end','An error message in the 4 blocks'],'"Figures from 14:05, update in progress." The person can work, and knows what the figures are worth. The wheel gives neither information nor an end.')],
 'During a breakdown, a page that insists becomes part of the breakdown.','text'))
ok(1000*4*3*3,36000);ok(2000*3600,7.2e6);ok(2000*3600/30,240000)
SRC5=X[-1]['code']['src']
js('banque A','','error',pre='(async()=>{const getBalance=async()=>1,getCards=async()=>2,getAds=async()=>{throw Error()},show=()=>console.log("ok"),showError=()=>console.log("error");'+SRC5+'})()')

case('The letter that disappeared',
 JC('An online editor saves the draft like this. On computers, everything is fine. On phones, texts disappear.','''
addEventListener("beforeunload",
  () => {
    localStorage.draft = text.value
  })
''',[
  S('What happens on phones?',['The page is closed without this event','localStorage does not exist on phones','The text is too long for a small screen','The keyboard erases the text on leaving'],'People switch to another application, then the system closes the browser to free memory. The page is not told: its only chance to save has not taken place.'),
  S('When do you save?',['At each pause, and when it is hidden','At each opening of the application','Every ten minutes, exactly on time','When the person thinks of doing it'],'After about a second without typing, regularly during long typing, then at visibilitychange when the page becomes hidden. A little text can still be lost, not one hour. Say so if a save fails.'),
  S('The editor is also used in a library. What do you add?',['A draft tied to the account, then erased','A draft kept for ten years on the device','A draft shared by all users of the site','A window which reads the draft out loud'],'Erase the local copy once the text is on the server, and on logout. Otherwise, the next person opens the letter of the previous one.')],
 'Saving at the end means betting that there will be an end.'),
 JC('Automatic saving works perfectly. And yet a message arrives: "My 2,000 words have gone."','''
10:00   2,000 words saved
10:05   all selected, "a" typed
10:06   automatic save: 1 word
10:07   tab closed
''',[
  S('What is on the server at 10:07?',['1 word: the mistake was saved','2,000 words: the longest text','2,001 words: both were added','Nothing: the tab was closed'],'The saving did its job: it kept the latest state. But the latest state was a mistake, and undoing disappeared with the tab.'),
  S('What would have saved this text?',['Keeping several versions, with the time','Saving more often, at every single letter','Forbidding people to select everything','Asking "Are you sure?" at each letter'],'With versions, the text of 10:00 is still there. Saving more often would only have recorded the mistake faster.'),
  S('How do you avoid keeping thousands of versions?',['Close together when recent, then rarer','Only the first one, and only the last','All of them, as long as there is room','One per month, on a date that is fixed'],'For example one per minute for an hour, one per hour for a day, one per day for a year, then nothing older. State the rule to people: these are also texts that they may want to erase for good.')],
 'Saving protects against breakdowns. Versions protect against mistakes.','text'))
if __name__=='__main__':
    measure()
    done('js-state-1','js-pro','State and data in the browser','Expert level: who owns each value, answers in disorder, several tabs, conflicts, unstable networks, partial failures and unsaved work','js','js-w4','web-expert')
