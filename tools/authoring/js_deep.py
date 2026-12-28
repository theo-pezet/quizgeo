from jslib import *
card('queue-emptied-in-full','Queue emptied in full','The browser takes one task, then runs every promise callback waiting, including those added meanwhile, before the next task or the next display. A chain that feeds itself without end therefore freezes the page like an endless loop. To let clicks through, start a new task.','A then that starts itself again: no click, no display, and no error.','Running all the waiting promise callbacks before anything else gets its turn.')
card('pause-even-when-ready','Pause even when ready','await sets the rest of the function aside, even if the value is already there, and the caller goes on. What comes before the first await runs at once, what comes after runs later. Adding or removing an await thus changes an order on which other code may silently rely.','await 5: the next line still waits for the current code to end.','Setting the rest of a function aside although its value needs no waiting.')
card('world-changed-meanwhile','World changed meanwhile','Between two lines without await, no waiting task can cut in; only the functions you call yourself can change things. Across an await, others run. What you read before may be old: read again, or calculate in one go. A single thread does not prevent two operations from mixing.','total += await price(): two calls together, one amount lost.','Distrusting a value read earlier, because other code ran during the wait.')
card('delay-as-a-minimum','Delay as a minimum','The number given to setTimeout means "not before", not "exactly at". The current code, the tasks in front and hidden tabs add to it. After several nested calls, browsers impose at least 4 ms. To know how much time has passed, subtract two times instead of counting ticks.','A clock that adds 1 per tick runs slow in a hidden tab.','Treating a timer as the earliest moment and not as an appointment.')
card('click-made-by-a-script','Click made by a script','element.click() runs the listeners at once, inside your code: promises wait until it has ended. With the finger of a visitor, the stack is empty after each listener, and promises pass between two of them. A test can therefore see an order that no visitor will see.','b.click(): 1, 2, promise. By hand: 1, promise, 2.','Triggering listeners from code, in an order that differs from the real one.')
card('promise-nobody-holds','Promise nobody holds','A promise neither awaited nor returned goes off alone. The caller thinks the work is done, the try around it does not see its error, and a test passes before the end. Return it, await it, or give it its own catch. forEach ignores all those created in its function.','list.forEach(async ...), then "All saved": the saves may not be over.','Losing the end and the errors of work that was started without being awaited.')
card('read-above-write-here','Read above, write here','Reading a property climbs through the prototypes until it is found. Assigning normally creates it on the object itself, and hides the one above. But push on an inherited array changes the array of everybody. This is how a setting leaks from one object to its neighbours.','a.tags.push("x") touches the parent, a.tags = ["x"] does not.','Knowing that lookups go up to the parent while assignments stay on the object.')
card('one-each-or-one-for-all','One each or one for all','A method written in a class exists once, on the prototype. A field is created again for each object, even when it holds an arrow function. The arrow keeps its this, but takes memory per object, and hides a method of the same name written in a child class.','10,000 rows with 5 arrow fields: 50,000 functions.','Choosing between a shared method and a function copied into every object.')
card('constructor-that-calls-too-early','Constructor that calls too early','The parent constructor runs before the fields of the child exist. If it calls a method that the child has redefined, this method finds undefined, or an error for a private field, and what it writes can then be overwritten. A constructor stores values; the work starts in a separate call.','init() fills in value, then the field value = "" erases it.','Using a child method before the object has finished being built.')
card('type-that-crosses-a-frame','Type that crosses a frame','By default, instanceof looks for a prototype, it does not judge the nature of a value. An array from an iframe has other prototypes, so instanceof Array says no. Two copies of a library give the same surprise. Array.isArray recognizes arrays from everywhere; for your own data, check the shape.','[] from an iframe: instanceof Array is false.','Recognizing a value that was built by another window or another copy.')
card('reachable-therefore-kept','Reachable, therefore kept','An object is not freed because you have finished with it, but once no path leads to it any more: global variables, running code, active timers, listeners. Two objects that point to each other can leave together. To free something, find the path that remains and cut it.','history = [big], then big = null: the array still holds it.','Understanding that memory depends on the remaining paths and not on usefulness.')
card('listener-that-holds-on','Listener that holds on','A listener keeps alive what its function uses. On window, which lasts as long as the page, it holds back a closed panel and its data. Remove it on closing, with the same function and the same capture option, or give the same AbortController signal to all the listeners of the panel and abort once.','addEventListener("resize", f, { signal }), then abort().','Detaching what was attached to the page when a part of the screen closes.')
card('cache-that-never-forgets','Cache that never forgets','A Map keeps each entry until someone removes it. Used as a cache without a limit, it grows as long as the page lives. Give it a maximum size or an age. If the key is an object that belongs to others, a WeakMap lets the entry leave with it, but cannot be listed or counted.','20,000 searches kept in a tab that stays open all day.','Setting a limit on the results kept to avoid calculating them again.')
card('leak-or-normal-use','Leak or normal use','Memory that rises proves nothing: cleaning takes place when the browser decides. Repeat the same action, force the cleaning in DevTools, and look at the floor. If it rises each time, compare two heap snapshots and read what retains the additional objects.','10 openings, cleaning, +20 MB; 10 more, cleaning, +20 MB again.','Comparing the memory left after cleaning before accusing the code.')
card('identifier-that-changes','Identifier that changes','Beyond 9,007,199,254,740,991, a number no longer represents each integer. An id of 19 digits written as a number in JSON may be rounded on reading, without any error. The safest is for the server to send it as text. What is compared but never calculated has no reason to be a number.','The order ending in 993 is read as 992, which may exist.','Keeping long references as text so that they survive being read.')
card('rounding-that-builds-up','Rounding that builds up','A decimal calculation can round at each step, and the gaps add up. Count money in whole cents, decide when to round, and who receives the last cent. For measurements, compare with a margin suited to their size and not with ===. toFixed changes the display, not the calculation.','100 euros shared between 3: 33.33 each, and one cent to assign.','Controlling where small calculation gaps appear and who bears them.')
card('day-read-as-an-instant','Day read as an instant','new Date("2027-03-14") means midnight in UTC. With a time but no zone, the text means local time. In New York, the first one displays 13 March. A birthday or an arrival is a day, not an instant: keep the text, or a Temporal.PlainDate in recent browsers.','Arrival typed on the 14th, displayed on the 13th in New York.','Avoiding a time zone for something that is only a square on the calendar.')
card('day-that-lasts-23-hours','Day that lasts 23 hours','When the clocks change by an hour, a local day lasts 23 or 25 hours; a few places shift by less. Adding 24 hours is thus not adding a day. And 31 January plus one month? Date overflows into March. Choose the rule with the business, then calculate in days or months.','Alarm at 9:00, plus 24 hours: 10:00 after the change in spring.','Counting on the calendar rather than in fixed numbers of hours.')
card('values-on-demand','Values on demand','A generator calculates each value when it is asked for. It avoids a large array and allows an endless series, but a single pass uses it up: a second loop finds nothing. Leaving a loop early closes it and runs its finally. To read it twice, create it again.','[...g].length is 2, then [...g].length is 0.','Producing a series step by step, for one reader and one pass.')
card('work-sent-elsewhere','Work sent elsewhere','A worker calculates without blocking the page, but does not see its variables. Messages are copied: functions are refused, class methods are lost. An ArrayBuffer can be transferred without a copy, and the sender then loses it. A short task can cost more to send than to do.','3 seconds of calculation: worth it. 1 ms on 40 MB: probably not.','Moving a long calculation off the page while weighing the cost of messages.')

q(J('In which order are the letters printed?','''
const p = Promise.resolve()
setTimeout(() => console.log("T"))
p.then(() => {
  console.log("A")
  p.then(() => console.log("B"))
})
console.log("S")
''',['S, A, B, T','S, A, T, B','S, T, A, B','A, B, S, T'],'B is added while the promise queue is being emptied, and still passes before the timer: the queue is emptied to the end, newcomers included.'),
  J('Two timers are ready. In which order does this print?','''
setTimeout(() => {
  console.log("1")
  Promise.resolve()
    .then(() => console.log("p"))
})
setTimeout(() => console.log("2"))
''',['1, p, 2','1, 2, p','p, 1, 2','2, 1, p'],'Each timer is a task of its own. The promises born in the first one pass before the second one begins.'))
q(J('What is printed first, and why?','''
const end = Date.now() + 200
setTimeout(() => console.log("T"), 10)
function again() {
  if (Date.now() < end)
    Promise.resolve().then(again)
  else console.log("end")
}
again()
''',['end: the chain blocks the timer','T: its 10 ms are over well before','T: timers go in front of promises','end: a timer waits for 200 ms or more'],'For 200 ms, each promise adds another one to the queue, which is never empty. The timer, the clicks and the display wait. Without the end condition, the page would stay frozen.',want='end, T',wait=400),
  J('Each step goes through setTimeout, in a visible tab that nothing else slows down. What is normally printed first?','''
const end = Date.now() + 200
setTimeout(() => console.log("T"), 10)
function again() {
  if (Date.now() < end)
    setTimeout(again)
  else console.log("end")
}
again()
''',['T: each step lets others through','end: the chain still blocks the timer','end: it was started before the timer','T and end, at exactly the same moment'],'Each step is a separate task: between two of them, the browser can run a timer, handle a click or draw. That is how you share the thread.',want='T, end',wait=500))
q(J('The value is already there. In which order does this print?','''
async function show() {
  console.log("A")
  await null
  console.log("B")
}
show()
console.log("C")
''',['A, C, B','A, B, C','C, A, B','A, C'],'Up to the first await, an async function runs like any other. Then its rest goes into the promise queue, even without anything to wait for.'),
  J('A cache avoids the wait. In which order does this print now?','''
const cache = "ready"
async function show() {
  console.log("A")
  if (!cache) await null
  console.log("B")
}
show()
console.log("C")
''',['A, B, C','A, C, B','C, A, B','B, A, C'],'await is not reached, so nothing is postponed. Depending on the cache, the same function thus gives two orders: a defect that appears "one time in two".'))
q(J('Two amounts are added at the same time. What does this print?','''
let total = 0
const price = async n => n
async function add(n) {
  total += await price(n)
}
Promise.all([add(10), add(5)])
  .then(() => console.log(total))
''',['5','15','10','0'],'total is read before the await. Both calls have read 0, then write 0 + 10 and 0 + 5. The last one wins, and 10 is lost.'),
  J('Two amounts are added at the same time, in two lines. What does this print?','''
let total = 0
const price = async n => n
async function add(n) {
  const p = await price(n)
  total += p
}
Promise.all([add(10), add(5)])
  .then(() => console.log(total))
''',['15','5','10','0'],'Reading and writing total now take place after the wait, in one go. Nothing can slip in between. The two versions look alike, and only one is correct.'))
q(J('How long after the start is T printed, approximately?','''
setTimeout(() => console.log("T"), 50)
const end = Date.now() + 200
while (Date.now() < end) {}
''',['200 ms: once the loop is over','50 ms: in the middle of the loop','250 ms: the loop, then the delay','Never: the loop cancels the timer'],'The delay runs during the loop, but the callback needs the thread to be free. It can start once the loop gives it back, or a little later if other work is waiting, but without a second full delay.',want='late',pre='var t0=performance.now();console.log=()=>{var d=performance.now()-t0;OUT.push(d>=195&&d<240?"late":String(d))}',wait=150),
  Q('A stopwatch adds 1 at each setInterval of 1,000 ms. After an hour in a hidden tab, it is late. What do you change?',['Display now minus the starting time','Ask for a tick every 100 ms instead','Add the missing seconds each minute','Replace setInterval with setTimeout'],'Browsers slow down timers in hidden tabs, and a tick can always be late. The difference between two times remains right, whatever the number of ticks.'))
CL='''
<button id="b">Go</button>
<script>
  b.addEventListener("click", () => {
    Promise.resolve()
      .then(() => console.log("p"))
    console.log("1")
  })
  b.addEventListener("click", () =>
    console.log("2"))
  %s
</script>
'''
q(J('The script clicks on the button itself. In which order does this print?',CL%'b.click()',['1, 2, p','1, p, 2','p, 1, 2','2, 1, p'],'The script is still running during b.click(). The promise must wait until it ends, so both listeners pass first.'),
  JV('A visitor clicks on the button with the mouse. In which order does this print?',CL%'// waiting for a real click',['1, p, 2','1, 2, p','p, 1, 2','2, 1, p'],'After the first listener, no code is running any more: the promise queue is emptied before the second one. A test with b.click() would not have shown this order.'))
q(J('In which order does this print?','''
const save = async x => {
  await null
  console.log("saved", x)
}
const list = [1, 2]
list.forEach(x => save(x))
console.log("done")
''',['done, saved 1, saved 2','saved 1, saved 2, done','saved 1, done, saved 2','done'],'forEach starts the two functions and waits for neither. "done" announces work that has not taken place, and that may still fail.'),
  J('The loading fails. What does this print?','''
async function load() {
  throw new Error("no network")
}
async function start() {
  try { return load() }
  catch { return "old data" }
}
start().then(
  v => console.log(v),
  e => console.log(e.message))
''',['no network','old data','undefined','nothing at all'],'load() gives a promise that is already rejected, but returning it throws nothing inside the try. With return await load(), the catch would have seen the error and given the old data.'))
q(J('a and b share the same parent. What does this print?','''
const base = { tags: [], size: 1 }
const a = Object.create(base)
const b = Object.create(base)
a.size = 5
a.tags.push("new")
console.log(b.size, b.tags.length)
''',['1 1','5 1','1 0','5 0'],'a.size = 5 creates a property on a, and b does not see it. a.tags.push reads the array of the parent and changes it: b sees the new label.'),
  J('What does this print?','''
const base = { tags: ["x"] }
const a = Object.create(base)
a.tags = ["new", "big"]
console.log(a.tags.length)
delete a.tags
console.log(a.tags.length)
''',['2, 1','2, 0','2, 2','2, then an error'],'The assignment had hidden the array of the parent without touching it. Once the property of a is removed, reading climbs again and finds the original.'))
q(J('The child redefines run. What does this print?','''
class Task {
  run = () => "parent"
}
class Big extends Task {
  run() { return "child" }
}
console.log(new Big().run())
''',['parent','child','parent, then child','An error: run exists twice'],'The field is placed on the object itself, the method of the child on its prototype. Reading begins with the object: the arrow of the parent hides the method.'),
  J('What does this print?','''
class Row {
  a() {}
  b = () => {}
}
const x = new Row()
const y = new Row()
console.log(x.a === y.a, x.b === y.b)
''',['true false','false true','true true','false false'],'The method a exists once for all rows. The field b is created for each of them. With a few objects it does not matter; with tens of thousands, it can be measured.'))
EM='''
class Field {
  constructor() { this.init() }
  init() {}
}
class Email extends Field {
  %s
  init() { this.value = "a@b.com" }
}
const e = new Email()
console.log(e.value || "empty")
'''
q(J('What does this print?',EM%'value = ""',['empty','a@b.com','undefined','An error in init'],'The parent calls init, which writes the address. Then the fields of the child are created, and value = "" erases it. No error, just a lost value.'),
  J('The field is declared without a starting value. What does this print?',(EM%'value').replace('e.value || "empty"','e.value'),['undefined','a@b.com','null','An error in init'],'A field that is only declared is created all the same, with undefined, and after the parent constructor. In standard JavaScript, it is not a simple comment about a type.'))
q(J('The array comes from an iframe. What does this print?','''
<iframe id="f"></iframe>
<script>
  const list =
    new f.contentWindow.Array(1, 2)
  console.log(
    list instanceof Array,
    Array.isArray(list))
</script>
''',['false true','true true','true false','false false'],'Each window has its own Array. instanceof compares with the one of this page, and does not find it. Array.isArray does not depend on the window.'),
  J('An ordinary object is given the prototype of arrays. What does this print?','''
const o = Object.create(
  Array.prototype)
console.log(
  o instanceof Array,
  Array.isArray(o))
''',['true false','true true','false true','false false'],'Here instanceof only looks at the prototypes, and lets itself be fooled in both directions. It does not answer the question "is this really an array?".'))
q(JV('Can the browser free these two objects?','''
let a = { name: "A" }
let b = { name: "B" }
a.friend = b
b.friend = a
a = null
b = null
''',['Yes: no path leads to them any more','No: each one still holds the other','No: a loop blocks the cleaning','Yes, but only when the tab closes'],'What counts is the path from the page, not the links between them. Some old engines counted the links and got this case wrong; current ones do not.'),
  JV('The page goes on using history after this code. Can the browser free the large object?','''
let big = { data: "50 MB of rows" }
const history = [big]
big = null
''',['No: the array still leads to it','Yes: big no longer points to it','Yes: null erases the object itself','No: a const array is never freed'],'null only cuts one path. As long as history can be reached, so can its content. Look for all the paths, not just the obvious one.'))
q(J('A panel is opened and closed 100 times. How many times does draw run at the next resize?','''
function open(data) {
  const f = () => draw(data)
  window.addEventListener("resize", f)
}
function close() {
  panel.remove()
}
''',['100: one per opening','1: the same line adds it once','0: the panels are closed','2: opening, then closing'],'Each opening creates a new function, so a new listener. Removing the panel from the page does not touch window. The data of the 100 panels are held back too.',want='100',pre='var N=0,panel={remove(){}};function draw(){N++}',post='for(let i=0;i<100;i++){open(i);close()}N=0;dispatchEvent(new Event("resize"))',expr='String(N)'),
  J('Is the listener removed?','''
window.addEventListener("resize",
  () => draw(data))
window.removeEventListener("resize",
  () => draw(data))
''',['No: it is another function','Yes: the text is identical','Yes: resize accepts only one','No: window refuses removal'],'Two functions written the same way are two different objects. Keep the function in a variable, or pass a signal and call abort() when closing.',want='1',pre='var N=0,data=1;function draw(){N++}',post='dispatchEvent(new Event("resize"))',expr='String(N)'))
q(Q('A Map keeps the result of each search, by its text. The tab stays open all day, and its memory rises. What do you do?',['Limit the size, remove the oldest','Replace this Map with a WeakMap','Replace this Map with an object','Declare the Map with const, not let'],'A WeakMap refuses text as a key, and an object would grow just as much. A cache needs a rule for forgetting: a number of entries, an age, or both.'),
  J('A colleague tries a WeakMap to keep search results. What happens?','''
const cache = new WeakMap()
cache.set("red shoes", [12, 40])
console.log(cache.has("red shoes"))
''',['An error: text cannot be a key','true: the search has been kept','false: the entry has already left','undefined: a WeakMap hides its keys'],'A WeakMap follows the life of its key, and a text does not have one: the same text can be written again at any time. It suits keys that are objects, such as elements of the page.',want='Uncaught TypeError'))
q(Q('A page goes from 80 to 140 MB in five minutes of use. What do you conclude?',['Nothing yet: cleaning may come later','A leak: the memory has nearly doubled','A leak: a page must remain stable','Nothing: 140 MB is always acceptable'],'The browser cleans when it judges it useful. Force the cleaning, repeat the same action, and look at whether the floor rises.'),
  Q('You open and close the same panel 10 times, then force the cleaning: +20 MB. Again 10 times: +20 MB. What do you conclude?',['These openings leave memory behind','The browser has forgotten to clean','The panel needs 20 MB to be displayed','The first opening fills a cache'],'A cache filled once would rise only the first time. Here the floor goes on rising with the openings, even if not every single one is to blame. Compare two heap snapshots to see what is retained, and by whom.'))
q(J('What does this print?','''
const t = '{"id": 9007199254740993}'
console.log(JSON.parse(t).id)
''',['9007199254740992','9007199254740993','9007199254740990','An error: id too large'],'This integer has no exact number, so the nearest possible one is taken, silently. The simplest repair that works everywhere is a text in the JSON: "id": "9007199254740993".'),
  J('What does this print?','''
const n = 9007199254740992
console.log(n + 1 === n, n + 2 === n)
''',['true false','false false','true true','false true'],'At this size, numbers advance two by two: n + 1 does not exist and falls back on n. A counter or an id can then be equal to its neighbour.'))
q(J('Three amounts are added. What does this print?','''
const list = [0.1, 0.2, 0.3]
let sum = 0
for (const x of list) sum += x
console.log(sum === 0.6)
console.log(sum.toFixed(2))
''',['false, 0.60','true, 0.60','false, 0.61','true, 0.6'],'The sum is 0.6000000000000001. toFixed hides the gap on the screen, but the test still fails. In cents, 10 + 20 + 30 is exactly 60.'),
  J('100 euros are shared between three people, in cents. What does this print?','''
const cents = 10000
const part = Math.round(cents / 3)
console.log(cents - part * 3)
''',['1','0','-1','0.01'],'3,333 cents each, and one is left over. Whole numbers do not make the question disappear, they make it visible: who receives the last cent?'))
q(J('What does this print?','''
const price = 1.005
console.log(price.toFixed(2))
''',['1.00','1.01','1.005','1.0'],'The number stored is slightly below 1.005, so rounding goes down. The rule is respected, but on another number than the one you read.'),
  J('What does this print?','''
console.log(Math.round(2.5))
console.log(Math.round(-2.5))
''',['3, -2','3, -3','2, -2','2, -3'],'Math.round sends the exact halves upwards, thus towards zero for negative numbers. A sale and its refund can then differ. Accounting may require another rule: write it down.'))
q(J('The computer is in New York. What does this print?','''
const d = new Date("2027-03-14")
console.log(d.getDate())
''',['13','14','15','NaN'],'A date alone is read as midnight in UTC. At that moment, it is still the evening of the 13th in New York. The same code prints 14 in Paris, so the author sees nothing.'),
  J('The computer is in New York, and the text contains a time. What does this print?','''
const t = "2027-03-14T00:00"
const d = new Date(t)
console.log(d.getDate())
''',['14','13','15','NaN'],'With a time and without a zone, the text is read in local time. Two texts that look alike thus follow two different rules. Add Z or an offset when you mean an instant.'))
q(J('In New York, clocks go forward on 14 March 2027. How many hours does this print?','''
const a = new Date(2027, 2, 13, 12)
const b = new Date(2027, 2, 14, 12)
console.log((b - a) / 3600000)
''',['23','24','25','1'],'From noon to noon, one hour has disappeared during the night. Dividing a duration by 24 hours to count days gives 0.96 here: count on the calendar.'),
  J('One month after 31 January 2027: what does this print, month then day?','''
const d = new Date(2027, 0, 31)
d.setMonth(1)
console.log(d.getMonth() + 1)
console.log(d.getDate())
''',['3, 3','2, 28','2, 31','3, 1'],'31 February does not exist: Date counts on from the 28th and reaches 3 March. For a subscription, the last day of February is often expected: it is up to you to write this rule.'))
q(J('What does this print?','''
function* ids() {
  yield 1
  yield 2
}
const g = ids()
console.log([...g].length)
console.log([...g].length)
''',['2, 0','2, 2','2, 1','1, 1'],'The first pass has used everything up. The second finds nothing, without an error. A function that receives an iterator and goes through it twice has this defect.'),
  J('The loop stops at the first row. What does this print?','''
function* rows() {
  try { yield 1; yield 2 }
  finally { console.log("closed") }
}
for (const r of rows()) {
  console.log(r)
  break
}
''',['1, closed','1','1, 2, closed','closed, 1'],'By leaving the loop, break closes the generator, which runs its finally. A file or a connection can thus be given back, even when we do not read everything.'))
q(J('A message to a worker follows the same copying rules. What does this print?','''
class Price {
  constructor(v) { this.v = v }
  show() { return this.v + " EUR" }
}
const p =
  structuredClone(new Price(5))
console.log(p.v, typeof p.show)
''',['5 undefined','5 function','undefined undefined','An error: class refused'],'The data are copied, not the prototype. On the other side there is a plain object, without show. Send simple data, then rebuild the object if it is needed.'),
  J('The buffer is transferred, as it can be to a worker. What does this print?','''
const a = new ArrayBuffer(8)
const b = structuredClone(a,
  { transfer: [a] })
console.log(a.byteLength)
console.log(b.byteLength)
''',['0, 8','8, 8','8, 0','4, 4'],'The memory changes owner instead of being copied: it is quick, even for a large one. The former owner has nothing left, and must not read it any more.'))

case('The last seat',
 JC('A ticket office, on a single Node server. One seat is left. Ana and Tom click almost at the same time, and both payments succeed.','''
let stock = 1
async function buy(who) {
  if (stock > 0) {
    await pay(who)
    stock = stock - 1
  }
}
buy("Ana")
buy("Tom")
''',[
  S('What is the result?',['Both have paid, and stock is -1','Ana has paid, and Tom is refused','Both have paid, and stock is 0','Nobody has paid, and stock is 1'],'Tom passes the test while Ana is paying: stock is still 1. Then each one removes a seat.'),
  S('A colleague says: "One thread, so no conflict is possible." What do you answer?',['await lets the other purchase through','Node has in fact one thread per visitor','The conflict comes from the bank alone','It is true: the figure is a display error'],'One thread guarantees that no other purchase cuts in between two lines without await. The test and the subtraction are separated by one.'),
  S('What is the best correction on this server?',['Take the seat before the await','Test the stock again after the await','Add a pause before the first test','Write stock-- instead of stock - 1'],'Testing and reserving in one go closes the gap. Testing again afterwards would leave a person who has paid without a seat. If the payment fails, the seat must be given back.')],
 'Look for each await between a check and the action that depends on it.'),
 JC('The office now takes the seat before the payment. Ana\'s card is refused: pay throws an error.','''
let stock = 1
async function buy(who) {
  if (stock === 0) return "full"
  stock = stock - 1
  await pay(who)
  return "sold"
}
''',[
  S('The error of Ana is caught higher up, and the server goes on. What does Tom receive, one minute later?',['"full", for a seat that nobody has','"sold", since the seat is free again','"full", because Ana has the seat','An error, the same one as Ana'],'The seat was taken, then the error left the function before anything gave it back. A success story was planned, not a failure.'),
  S('Where do you give the seat back?',['In a catch, then throw the error again','In a finally, so in every single case','Before the await, just to be safe','In a timer, one hour after the error'],'A finally would also give it back after a successful payment. Throwing the error again lets the page announce the refusal. An answer that never came needs separate treatment.'),
  S('Tomorrow there will be 3 servers, each with this code. Is that enough?',['No: a shared place must reserve the seat','Yes: each server has a single thread','Yes, if all three start together','No: the three need the same clock'],'Three variables named stock make three different truths. An update such as "remove 1 if stock is above 0", done in one go by a shared database, decides for everyone.')],
 'Reserve in one go, give back on failure, and in the place that everybody shares.'))
js('stock A',X[-1]['code']['src'],'-1 2',pre='var P=0;async function pay(){P++;await null}',expr='stock+" "+P')
js('stock B',X[-1]['variants'][0]['code']['src'],'refused, full',pre='async function pay(){await null;throw Error("refused")}',post='buy("Ana").catch(e=>console.log(e.message)).then(()=>buy("Tom")).then(v=>console.log(v))')
js('stock A corrigé','','0 1',pre='var stock=1,P=0;async function pay(){P++;await null};async function buy(){if(stock===0)return "full";stock--;try{await pay()}catch(e){stock++;throw e}};buy();buy()',expr='stock+" "+P')

case('The memory that rises',
 JC('A customer dashboard slows down during the day. You open and close the same panel, forcing the cleaning before each reading:','''
at the start              60 MB
after 10 openings         85 MB
after 20 openings        110 MB
after 30 openings        135 MB
''',[
  S('How much memory stays per opening, on average?',['2.5 MB','25 MB','4.5 MB','0.4 MB'],'(135 - 60) / 30. The rise is regular, and it survives the cleaning: this looks very much like a leak.'),
  S('What is the next thing to look at?',['What retains the extra objects','The total size of the scripts','The time that a cleaning takes','The number of rows in the database'],'Two heap snapshots, before and after ten openings, show the extra objects. For each one, DevTools gives the path which keeps it alive.'),
  S('The path goes from window to a resize listener, which holds the panel itself. What do you do?',['Remove it when the panel closes','Reload the page every two hours','Set the panel to null on closing','Move the listener into the panel file'],'The panel can be reached from window through its listener. Setting your own variable to null would not cut that path.')],
 'Repeat, clean, compare, then cut the path that remains.','text'),
 JC('Another page. A colleague announces a leak, with these figures:','''
at the start              60 MB
after 1 hour of use      190 MB
after a forced cleaning   63 MB
''',[
  S('Do these figures show a leak?',['No: almost everything was given back','Yes: 190 MB is three times the start','Yes: 3 MB have never been returned','No: a leak would take a whole day'],'What could be freed was freed. A gap of 3 MB, seen once, does not say anything: repeating the measurement would tell.'),
  S('Yet the page closes on its own on small phones. Which figure interests you?',['The 190 MB, before the cleaning','The 63 MB, after the cleaning','The 60 MB, just after loading','The 3 MB, between start and end'],'A phone with little memory may close a page which takes too much at a given moment, even if it is about to give it back. It remains a hypothesis to test on such a phone.'),
  S('How do you lower the peak?',['Create less at once, row by row','Force the cleaning from the script','Keep everything in a larger cache','Replace let with const everywhere'],'An ordinary page cannot trigger the cleaning. It can avoid loading 50,000 rows and copying them three times to show 20.')],
 'A leak and a high peak are two problems, with two different repairs.','text'))
ok((135-60)/30,2.5)

case('The day before',
 JC('A hotel. Customers in New York see their arrival on 13 March, although they typed 14. In Paris, nobody sees anything wrong.','''
const typed = "2027-03-14"
const d = new Date(typed)
console.log(d.getDate())
''',[
  S('Where does the gap come from?',['The text is read as midnight in UTC','The clocks change on 14 March there','getDate() counts the days from zero','The server is in the wrong country'],'At midnight in UTC, it is 19:00 or 20:00 the day before in New York. The change of time is a coincidence here: the gap exists in January too.'),
  S('In what form do you keep an arrival?',['A day, without a time or a zone','An instant in UTC, at midnight','An instant in UTC, at noon','An instant, at midnight for the customer'],'"The 14th" is the 14th at the hotel, wherever the customer is. The text 2027-03-14 says it exactly, as does a Temporal.PlainDate.'),
  S('A colleague adds 12 hours, "to be in the middle of the day". What do you say?',['It fails further east: New Zealand','It is right for all countries','It fails in Paris, but only in winter','It works, but not on phones'],'Noon in UTC is already the next day from UTC+12 onwards, so in New Zealand. The repair moves the defect to people who will be less often heard.')],
 'A day on the calendar is not an instant. Treating it as one makes it move.'),
 JC('A course takes place every Monday at 9:00 in Paris, with no end date. In winter, "08:00 in UTC" was saved. Clocks go forward on 28 March 2027. On Monday 29:','''
const t = "2027-03-29T08:00Z"
const d = new Date(t)
console.log(d.toLocaleTimeString(
  "en-GB",
  { timeZone: "Europe/Paris" }))
''',[
  S('What time does the calendar display?',['10:00:00','09:00:00','08:00:00','11:00:00'],'In summer, Paris is two hours ahead of UTC. The instant has not moved, the time on the wall has: a pupil who trusts it arrives one hour late.'),
  S('What had to be saved for this course?',['Monday, 9:00, Europe/Paris','08:00 in UTC, and the city','Monday, 9:00, and "+01:00"','The instant of each course, in UTC'],'The rule is a time on the wall in a place. "+01:00" is only valid in winter. The name of the zone allows each instant to be calculated, even if the law changes.'),
  S('And for a payment received yesterday at 9:00?',['Its instant, in UTC','Its day, without a time','Its time, without a zone','Its weekday, and its zone'],'The past no longer changes: an instant describes it without ambiguity. It can be displayed afterwards in the zone of the reader.')],
 'Past event: an instant. Appointment that follows the local clock: a local time and a place. Birthday: a day.'))
js('hotel A',X[-1]['code']['src'],'13')
js('hotel Auckland','','14, 15, 13',pre='for(const [t,z] of [["2027-03-14T12:00Z","America/New_York"],["2027-03-14T12:00Z","Pacific/Auckland"],["2027-01-14","America/New_York"]])console.log(new Date(t).toLocaleDateString("en-GB",{timeZone:z,day:"numeric"}))')
js('cours B',X[-1]['variants'][0]['code']['src'],'10:00:00')

case('Two customers in one',
 JC('A shop connects a new delivery service. Two different parcels end up in the same customer file.','''
const a = '{"id": 9007199254740993}'
const b = '{"id": 9007199254740992}'
console.log(JSON.parse(a).id ===
  JSON.parse(b).id)
''',[
  S('What does this code print?',['true: both give the same number','false: the last digit is different','false: they are two separate objects','An error: these ids are too long'],'The first one has no exact number and is rounded to the second. There is no message: the file is simply wrong.'),
  S('Where do you correct first?',['In the JSON: ids sent as text','In the page: === replaced with ==','In the page: Math.round on each id','In the page: BigInt(id) after reading'],'After JSON.parse, the last digit is already lost: neither BigInt nor a rounding will bring it back. If the service refuses, recent browsers let the second argument of JSON.parse read the original digits, in context.source.'),
  S('And the parcels already saved?',['Compare them again with the service','Leave them: the error is very small','Add 1 to all of the saved ids','Delete all of the ids that are even'],'A rounded id can be that of another real parcel: nothing distinguishes it in your database. Only the source, reread as text, allows them to be sorted out.')],
 'An id is a name written with digits. We do not calculate with names.'),
 JC('An invoice displays 1.05, but the check "amount expected" refuses it.','''
const price = 0.35
const total = price * 3
console.log(total === 1.05)
''',[
  S('What does this code print?',['false','true','undefined','NaN'],'total is 1.0499999999999998. The display rounded it, the comparison did not.'),
  S('What is the sturdiest repair for money?',['Count in cents: 35 * 3','Compare with toFixed(2) texts','Write 1.0499999999999998 in the test','Round only the last line displayed'],'35 * 3 is exactly 105. Comparing rounded texts can suffice for one test, but the gaps continue to build up in the other calculations.'),
  S('Three lines at 33 cents, tax of 20%. Rounded per line: 21 cents of tax. On the total: 20. Which is right?',['The one set by the rule you must follow','21, because it is the most cautious one','20, because it is rounded a single time','Neither: the tax is 19.8 cents exactly'],'6.6 becomes 7, three times; 19.8 becomes 20. Both calculations are correct. Accounting and the law of the country decide, and the whole program must do the same.')],
 'Whole cents remove the invisible gaps. The visible ones require a decision.'))
js('id A',X[-1]['code']['src'],'true')
js('id BigInt','','9007199254740992',pre='console.log(BigInt(JSON.parse(\'{"id": 9007199254740993}\').id))')
js('facture B',X[-1]['variants'][0]['code']['src'],'false, 1.0499999999999998, 1.05',post='console.log(total);console.log(total.toFixed(2))')
ok(3*round(33*.2),21);ok(round(99*.2),20)

case('The report that freezes the page',
 JC('A button launches a calculation of 3 seconds. The author added a message so that people wait.','''
button.onclick = () => {
  label.textContent = "Working"
  const r = compute(rows)
  label.textContent = r
}
''',[
  S('What does the person see during the 3 seconds?',['The old text, and a frozen page','"Working", and a frozen page','"Working", and a page that responds','The result, but not yet complete'],'The text is changed at once in the page, but the browser draws only after the end of the task. "Working" is replaced before having been displayed.'),
  S('A colleague puts compute in Promise.resolve().then(). What changes?',['Nothing: this also precedes the display','"Working" appears, then the page freezes','The page responds during the calculation','The calculation becomes twice as short'],'Promise callbacks are run before the browser gets the chance to draw. A promise organizes the order, it does not create a second thread.'),
  S('What allows the page to respond?',['A worker, which sends the result','An async function around compute','A setTimeout of 0 around compute','A more visible message, in bold'],'setTimeout would let "Working" appear more often than not, then the page would freeze for 3 seconds. The worker calculates elsewhere. Cutting the work into short tasks is another way.')],
 'Asynchronous means "later", not "elsewhere".'),
 JC('The team is delighted, and sends everything to workers. A filter has become slow. Timing for 40 MB of objects:','''
copy to the worker        60 ms
filter                     1 ms
copy of the result         2 ms
''',[
  S('This filter runs once, and also takes 1 ms in the page. What do you do with it?',['Run it in the page: 1 ms','Give it a second worker','Send it twice as often','Copy the 40 MB in advance'],'63 ms instead of 1, and the copy also occupies the page. A worker is worthwhile when the calculation largely exceeds the transport, or when one copy serves many calculations.'),
  S('Another calculation takes 2 seconds on an ArrayBuffer of 40 MB. How do you send it?',['By transferring it, without a copy','By converting it into JSON text first','By sending it number by number','By putting it in a global variable'],'The calculation deserves a worker, and the buffer changes owner instead of being copied. JSON would add two conversions, and a worker does not see the variables of the page.'),
  S('Just after the transfer, the page draws from this buffer, and the drawing is empty. Why?',['The page no longer owns this memory','The worker has filled it with zeros','A transfer takes at least 2 seconds','The buffer can only be read once'],'Its size is now 0 on the page side. Wait for the worker to transfer it back, or keep a copy of the part needed for the drawing.')],
 'Before sending work elsewhere, count the journey there and back.','text'))
js('Working jamais dessiné',X[-1]['code']['src'],'0 fini',pre='var F=0,rows=1,button={},label={};function compute(){const e=Date.now()+150;while(Date.now()<e);return "fini"}',post='var go=0;requestAnimationFrame(()=>go=1);const before=()=>go;button.onclick();var R=go+" "+label.textContent',expr='R',wait=250)
js('promesse avant affichage','','p, dessin',pre='requestAnimationFrame(()=>console.log("dessin"));Promise.resolve().then(()=>{const e=Date.now()+150;while(Date.now()<e);console.log("p")})',wait=300)

case('All saved, really?',
 JC('An import displays "all saved". The next day, a row is missing. The server had refused "b".','''
async function saveAll(list) {
  list.forEach(async x => {
    await save(x)
  })
  return "all saved"
}
''',[
  S('The code writes await saveAll(list), and each save takes a moment. What does it receive?',['"all saved", without waiting','The error of "b", in its catch','"all saved", after three attempts','Nothing: the function stays blocked'],'forEach starts the saves and ignores their promises. The refusal arrives apart, in the console, without anyone being able to link it to the import.'),
  S('Which line makes the function wait and fail properly?',['await Promise.all(list.map(save))','await list.forEach(save)','list.map(async x => await save(x))','try { list.forEach(save) } catch {}'],'map gives the promises, Promise.all waits for them, await transmits the error. forEach returns undefined: waiting for it waits for nothing. This applies if save only uses its first argument.'),
  S('With Promise.all, "b" fails among 100 rows. What do you know about the others?',['Nothing: they continue without you','All of them have been cancelled','All of them have been saved','Those before "b" have been saved'],'Promise.all gives up waiting at the first error, but stops nothing. To say which rows went through, use Promise.allSettled and display the result of each one.')],
 'Whoever starts a promise must decide who waits for it and who hears its error.'),
 JC('The import now waits properly. With 10,000 rows, the server replies "too many requests".','''
async function saveAll(rows) {
  await Promise.all(rows.map(save))
}
''',[
  S('How many saves are started before the first answer?',['10,000','1,000','100','1'],'map calls save for each row, immediately. Promise.all limits nothing, it only waits. The browser may queue some requests, but the code has asked for them all.'),
  S('One row at a time, at 100 ms each: how long does it take?',['About 17 minutes','About 1 minute','About 100 seconds','About 3 hours'],'10,000 × 0.1 = 1,000 seconds. It is safe for the server, but long. Between one and ten thousand, there is room for a choice.'),
  S('What do you propose?',['A few at a time, or one grouped sending','10,000 at once, but during the night','10,000 at once, then again if it fails','One at a time, in 10,000 open tabs'],'Five at a time would take a little over 3 minutes if the server keeps its pace. Best of all, one request with 500 rows, if the service allows it. In every case, respect the limit it announces.')],
 'Waiting for everything and launching everything at once are two separate decisions.'))
SV='async function save(x){N++;await null;if(x==="b")throw Error("b refused")}'
js('import A',X[-1]['code']['src'],'all saved, Unhandled b refused',pre='var N=0;'+SV,post='saveAll(["a","b","c"]).then(v=>console.log(v),e=>console.log("vu",e.message))')
js('import corrigé','','vu b refused, 3',pre='var N=0;'+SV+';(async()=>{await Promise.all(["a","b","c"].map(save))})().catch(e=>{console.log("vu",e.message);console.log(N)})')
js('import B',X[-1]['variants'][0]['code']['src'],'10000',pre='var N=0;'+SV,post='saveAll(Array(10000).fill("a"));var N0=N',expr='String(N0)')
ok(10000*.1/60,16.7,.05);ok(10000*.1/5/60,3.33,.01)
if __name__=='__main__':
    mem('boucle','let a={name:"A"},b={name:"B"};a.friend=b;b.friend=a;W=[new WeakRef(a),new WeakRef(b)];a=null;b=null',0)
    mem('tableau','let big={data:1};var history=[big];W=[new WeakRef(big)];big=null',1)
    real('clic',CL%'// waiting for a real click','1, p, 2')
    measure()
    done('js-deep-1','js-pro','Understanding JavaScript deeply','Expert level: the order of execution, waiting without mixing, memory, numbers, dates, prototypes, generators and workers','js','js-w4','web-expert')
