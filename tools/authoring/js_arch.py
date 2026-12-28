# Les réponses sur React et Next.js ont été contrôlées le 24 décembre 2026 dans une application jetable
# (Next.js 16.5, React 19.3) : fichiers envoyés au navigateur, données visibles dans la page, code de statut.
from jslib import *
def node(name,files,main,want):
    # plusieurs fichiers affichés, exécutés ensemble par Node
    d=tempfile.mkdtemp()
    open(d+'/package.json','w').write('{"type":"module"}')
    for f,s in files.items(): open(d+'/'+f,'w').write(s)
    o=subprocess.run(['node',main],cwd=d,capture_output=True,text=True);g=o.stdout.strip() or next((l.split(':')[0] for l in o.stderr.split('\n') if 'Error:' in l),'')
    print('node',name,'conforme' if g==want else f'≠ voulu {want} mesuré {g}');shutil.rmtree(d)
def ts(name,s,*opts,want):
    d=tempfile.mkdtemp();f=d+'/x.ts';open(f,'w').write(s)
    o=subprocess.run(['npx','tsc','--strict','--target','es2022','--module','esnext','--ignoreConfig','--outDir',d,*opts,f],capture_output=True,text=True)
    g='refusé '+','.join(sorted({w.strip(':') for w in o.stdout.split() if w.startswith('TS')})) if o.returncode else subprocess.run(['node',d+'/x.js'],capture_output=True,text=True)
    if not isinstance(g,str): g=g.stdout.strip() or 'erreur '+next(l.split(':')[0] for l in g.stderr.split('\n') if 'Error:' in l)
    print('types',name,'conforme' if g==want else f'≠ voulu {want} mesuré {g} {o.stdout[:200]}');shutil.rmtree(d)

card('where-is-it-calculated','Where is it calculated?','Three moments are possible: once in advance, at each request on the server, or in the browser. Ask three questions: is it the same for everybody, how often does it change, what must react to the finger? The answer is given zone by zone, not for the whole site at once.','Product page in advance, stock on request, filters in the browser.','Choosing the moment and the place of the work for each part of a page.')
card('useful-before-the-script','Useful before the script','A page made by the server can be seen before its buttons work. During this gap, a click is lost or delayed. Reduce the code to be started, and rely on what works alone: a link that leads somewhere, a form with an address. The script then improves something already useful.','Search: a real form, which answers even without JavaScript.','Making the first seconds usable while the code has not yet started.')
card('border-of-the-browser','Border of the browser','With React Server Components, "use client" marks an entry point: this file and the imports that it uses go to the browser. Place it low, on the button and not on the page. A server component received as children stays on the server, even inside a client component.','"use client" on the layout: all that it imports follows.','Placing the marker as low as possible so that less code is sent.')
card('what-crosses-the-border','What crosses the border','What the server passes to a client component is written in the response, even if nothing displays it. Passing the whole user also sends the email and the internal notes. Give only the necessary fields, from a function that chooses them, and look at the real response in the network tab.','<Card name={user.name} /> rather than user={user}.','Sending only the necessary fields, because the rest can be read by whoever receives the page.')
card('server-function-is-a-door','Server function, open door','A function marked "use server" and used by the page can be called by a request, with any arguments. The button that hides it protects nothing. Treat it like a public API: who is asking, do they have the right to this object, are the values valid? Check it inside the function.','remove(id): check the owner of this id, not just the login.','Checking identity, rights and values in every action exposed by the server.')
card('page-sent-in-pieces','Page sent in pieces','The server can send the top of the page at once, then the slow part when it is ready. The person reads sooner, but the start can no longer be changed: the status code has left. Check before the first piece what can lead to a 404 or a redirection. Reserve the place of the missing piece.','Reviews in 2 s: the product is already readable.','Displaying the quick part first without losing control of the response.')
card('platform-first','Platform first','Browsers have learned to do a lot: dialog, popover, date fields, language formats, deep copies. The native version weighs nothing, follows the standards and stays up to date. Look at it first, with its limits: appearance, old browsers, special needs. A library must bring what is missing.','<dialog> with showModal(): page behind inactive, Escape to close, 0 KB.','Checking what the browser already offers before installing something.')
card('price-of-a-dependency','Price of a dependency','Installing takes a minute, keeping lasts for years: weight, updates, vulnerabilities, abandonment, and the packages it brings with it. Before adding it: who maintains it, how much of it will be used, how would we leave it? Thirty simple lines, tested, are sometimes a better deal.','1 function used, 40 packages installed.','Counting maintenance, risks and exit before adding a package.')
card('exit-door','Exit door','A supplier or a library called from sixty files holds the project. Surround it with a module of your own that speaks your language: pay(order), not the vocabulary of the supplier. On the day you leave, most of the work is in one place. Keep this for what may well be replaced.','payments.js is the only file that knows the supplier.','Isolating an external service behind a file that belongs to you.')
card('framework-for-a-need','Framework for a need','A framework brings answers to problems of a certain size: many screens, shared state, several developers. It asks in return for its rules, its updates and its weight. Start from the need: a site that is read is not an application that is used all day. Being fashionable is not a need.','12 pages and a form: HTML produced in advance is enough.','Choosing tools according to screens, team and lifetime, not reputation.')
card('cut-along-the-changes','Cut along the changes','Put together what changes together. If adding a field touches seven folders, the cutting follows the types of file and not the subjects. A folder "orders" with its screen, its rules and its tests can be read, changed and deleted in one go. Look at the last changes to find the true borders.','orders/ and customers/, rather than components/ and utils/.','Grouping files by subject, according to what is modified at the same time.')
card('copy-before-the-abstraction','Copy before the abstraction','Two pieces of code that look alike do not necessarily mean the same thing. Uniting them too early creates a function with options that serves everybody badly. Wait to see what really changes together. Undoing a bad union costs more than removing a duplicate.','VAT at 20% and a discount of 20%: same figure, two reasons.','Accepting a little repetition until the real common point is clear.')
card('arrows-in-one-direction','Arrows in one direction','Draw who imports whom. If the rules know the screens, and the screens know the rules, nothing can be tested or moved alone. In a circle, a file can also be read before the other is ready, and fail on starting. Put what is shared in a third file, lower down.','price.js knows no screen: it can be tested in 1 ms.','Making files depend on each other without ever going round in circles.')
card('module-shared-by-visitors','Module shared by visitors','A module is generally evaluated once, then shared by all those who import it. In a page, its variable serves one person. On a server, it serves all the visitors handled by the same instance. Nothing personal there: pass the user as a parameter, or use a context tied to the request.','let user at the top of a server file: Ana sees "Hello Tom".','Avoiding personal data in a variable that the server keeps between requests.')
card('where-types-stop','Where types stop','TypeScript reasons about what it is told. What comes from the network, a file or an old library is only a promise. It even accepts a few false things by choice, such as an index outside the array. Check at the entrance, turn on the strict options: "it compiles" is not "it is true".','list[0] is of type string, even if the list is empty.','Knowing the places where the checks of the compiler protect nothing.')
card('one-application-or-several','One application or several','Cutting a site into applications deployed separately mostly helps teams that hinder each other, or a part that must be isolated. In exchange: several versions of the same tools, a common style to maintain, journeys that cross borders. Try clear borders in a single project first.','4 people, 6 applications: more borders than people.','Separating deployments only for a precise need, such as teams that block each other.')
card('test-at-the-right-height','Test at the right height','A calculation rule is tested in thousands of quick cases, without a page. A journey such as paying is tested in a real browser, because the breakdown lies between the parts. Ask: which failure would hurt, and what is the cheapest test that would see it? The number of tests proves nothing.','VAT: 40 cases in 10 ms. Payment: 2 complete journeys.','Choosing the kind of check according to the failure that is feared.')
card('test-of-what-is-seen','Test of what is seen','A test that names a class or an internal function breaks at each tidying up, without a defect. Look for elements as a person does: a button called "Pay", a text that appears. The test then survives changes to the code, and fails when the service disappears.','getByRole("button", { name: "Pay" }), not ".btn-2 > span".','Writing checks that follow the experience of people and not the inside of the code.')
card('test-that-hesitates','Test that hesitates','A test that fails one time in twenty teaches people to ignore red. Starting it again hides the question: is it the test, or a real defect of order? Look for the usual causes: fixed wait, shared data, clock, network. Isolate it, repair it, or remove it, with someone responsible.','sleep(2000) replaced by waiting for the text "Paid".','Treating irregular failures as a defect to be explained, not as bad luck.')
card('decision-written-down','Decision written down','Two years later, nobody knows why this choice was made. Ten lines are enough: the context, the options, the choice, the price accepted, and what would lead to changing one\'s mind. Spend time on what is hard to undo, such as public addresses. Decide the rest quickly.','"No framework: 12 pages. To be reviewed if accounts are added."','Keeping a short trace of a choice, of its reasons and of its limits.')

q(Q('A product page is the same for everybody, changes twice a day and is read thousands of times. How do you avoid doing the same work each time?',['In advance, and again at each change','On the server, again at each request','In the browser, from an empty page','By hand, twice a day, at a fixed time'],'The work is done twice, then served thousands of times without a wait. Calculating it at each request would give the same page, later and at a higher price.'),
  Q('The page "My orders" is different for each person and must be up to date. How do you produce it?',['On request, for the person logged in','In advance, for each of the customers','In advance, with the name left blank','On request, then shared with everybody'],'It can be done on the server or by a request from the browser, but at the moment of the visit. In advance, it would be old; shared, it would show the orders of somebody else.'))
q(Q('The description of a product never changes, the stock changes every minute and may appear a little after the rest. How do you reuse the most work?',['Page in advance, stock asked for apart','Whole page calculated at each request','Whole page in advance, stock included','Whole page calculated in the browser'],'Each zone has its own rhythm. The essential appears at once, and only the small moving part costs a request. The order will check the stock anyway.'),
  Q('A scheduling tool, behind a login: few arrivals, hundreds of actions per session. What is acceptable?',['A longer start, then instant actions','A complete reload after each action','Pages prepared in advance for everyone','A site without any script, by principle'],'People open it once in the morning and work in it all day. The balance differs from that of a shop, where most people see one page and leave.'))
q(Q('A page from the server is visible after 1 second, and active after 4. Someone taps at 2 seconds on the menu, which only opens with JavaScript. What is likely?',['Nothing visible, or a late response','The menu opens, but without a style','The page starts again from the beginning','The tap is refused, with a message'],'The code that should respond has not started. Some frameworks keep the click and replay it later. In both cases, the person thinks that it is broken.'),
  Q('How do you make a search box useful from the very first second?',['A real form, which the browser can send','An animation until the code has started','A disabled field, with a waiting message','A field drawn as an image in the page'],'With an address and a field name, Enter works without waiting. When the script arrives, it adds suggestions. If it never arrives, the search is still there.'))
q(JV('React Server Components. dates.js contains no directive. Is its code sent to the browser?','''
"use client"
import { format } from "./dates"
export function Card({ user }) {
  return format(user.date)
}
''',['Yes: the border includes its imports','No: it lacks "use client" as well','No: a calculation stays on the server','Yes, but only in development mode'],'The directive marks an entrance, and what this file imports follows. A large library imported here goes with it. Checked with React 19 and Next.js 16.'),
  JV('Modal has "use client". Cart is a server component. Is the code of Cart sent to the browser?','''
// page.js, on the server
<Modal>
  <Cart />
</Modal>
''',['No: only its result is passed on','Yes: it is placed inside Modal','Yes: Modal imports all of its children','No, unless the modal is opened'],'Modal does not import Cart: it receives it as children, already prepared. It is the way to keep a large part on the server inside an interactive frame. Checked with Next.js 16.'))
q(JV('This runs on the server. Card is a client component that only displays the name. What can a visitor find in the page received?','''
const user = {
  name: "Lea",
  note: "Late payer"
}
return <Card user={user} />
''',['The name and the note','The name, as it is displayed','The note, as it is hidden','Neither of them, as React hides it'],'The whole object crosses the border, and is written in the page for the start of the component. Checked with Next.js 16: a search in the source is enough.'),
  Q('How do you prevent an internal field from leaving with an object one day?',['Give only the fields chosen, one by one','Hide this field in CSS in the component','Rename the field with a complicated name','Ask the component not to read this field'],'A function on the server chooses what is public, and a new field is not in it by default. The opposite, removing the forbidden fields, fails on the day someone adds one.'))
q(JV('The button that calls this function is only displayed to administrators. Nothing else checks the access. Who can trigger it?','''
"use server"
export async function remove(id) {
  await db.orders.delete(id)
}
''',['Whoever can send the right request','Administrators, as they see the button','The server only: its name says so','Nobody, as long as id remains secret'],'"use server" makes it callable from the browser. Hiding the button only hides a button. The function must check who is asking.'),
  Q('In a server function that changes an order, the login is checked. What else must be checked?',['That this person may change this order','That the page was opened with a mouse','That the button was visible on the screen','That the order was displayed recently'],'Being logged in does not give rights over all the orders: a customer has theirs, an employee may have others. Changing the number in the request is the simplest attack of all. Check the values received as well.'))
q(Q('A product page is ready in 100 ms, except for the reviews, which take 2 seconds. What do you do?',['Send the page, then the reviews after','Wait, then send everything in one go','Send the reviews first, then the page','Remove the reviews from the whole site'],'The person reads, looks and can buy. Reserve the space for the reviews so that the page does not jump, and provide for the case where they do not arrive.'),
  Q('The page is sent in pieces, with a normal status. After the first piece, the server discovers that the product does not exist. What status has the browser received?',['200: it left with the first piece','404: the server corrects the status','500: a page cannot be left half done','404, but only for search engines'],'The status precedes the content. Look for the product before sending anything, and let only secondary parts arrive late. Checked with Next.js 16.'))
q(J('Can the button behind receive the focus while the dialog is open?','''
<button id="back">Behind</button>
<dialog id="box">
  <button>OK</button>
</dialog>
<script>
  box.showModal()
  back.focus()
</script>
''',['No: the page behind is inactive','Yes: focus() can go everywhere','Yes, but only with the keyboard','No, unless the button is larger'],'showModal() sets the rest of the page aside, places the focus in the dialog and handles Escape. Rewriting this correctly takes a long time. With show(), the focus also moves in, but the page behind stays active.',want=False,expr='document.activeElement.id==="back"'),
  J('No library is installed. What does this print?','''
const list = ["Ana", "Tom", "Lea"]
const f = new Intl.ListFormat("en")
console.log(f.format(list))
''',['Ana, Tom, and Lea','Ana,Tom,Lea','Ana Tom Lea','An error: Intl is missing'],'Lists, numbers, currencies, dates, plurals: Intl knows them in many languages. A library must do better than that to deserve its place.'))
q(Q('A package would save you 30 simple lines. It brings 40 others with it. What do you do?',['Write these 30 lines, with their tests','Install it: 30 lines are always a risk','Install it, and hide the 40 from the team','Copy the 40 packages into the project'],'Each package is an update, a possible vulnerability and an author to be trusted. For thirty clear lines, the balance is on your side. For encryption, it would not be.'),
  Q('What do you look at first before adding a library that seems good?',['Its maintenance, and what it brings along','The color and the quality of its logo','The number of stars, and nothing else','The age of the first of its versions'],'Latest versions, answers to defects, number of maintainers, packages installed with it, weight in the page. Popularity helps, but many abandoned packages still have their stars.'))
q(Q('Which of these would you write yourself rather than borrow?',['The rules for the prices of your shop','The encryption of the passwords','The time zones of all the countries','The reading of PDF files received'],'Your rules are your business: nobody else knows them. The three others are full of traps already solved by specialists, and an error in them is expensive.'),
  Q('Sixty files call the payment supplier directly. The company is considering changing. What do you do first?',['One module of yours, which all files call','The replacement of the 60 files in one go','A second supplier called in the 60 files','A comment above each of the 60 calls'],'The files are moved one by one to this module, without changing supplier. Most of the change will then take place in a single file, unless the new supplier works in another way. Doing both at the same time would mix up two sources of errors.'))
q(Q('A museum wants 12 pages, changed once a month, and a booking form. What do you propose?',['Pages produced in advance, little script','An application entirely in the browser','A server which recalculates each visit','Four small applications, one per team'],'The content is to be read, by everybody, quickly. A site generator or a framework used in this way is suitable. What matters is not to send an application where pages are enough.'),
  Q('The project is two major versions behind on its framework. How do you catch up?',['One version at a time, tests in support','Both versions in one go, in a weekend','Never: what works must not be touched','By starting the whole project over again'],'Each step has its guide and its breakages, which can be found while there are few of them. Staying behind for ever ends with vulnerabilities that no longer receive any correction.'))
q(Q('Adding a field to orders requires changing seven folders, among them components, hooks, types and utils. What does this say?',['What changes together is far apart','The project still lacks a few folders','The field is too long for this project','The team should add fields less often'],'The folders sort files by type, whereas changes come by subject. A folder "orders" would contain almost everything that this change touches.'),
  Q('utils.js has 4,000 lines and is imported everywhere. What do you do?',['Bring each function near what uses it','Cut it into utils1.js and utils2.js','Forbid the team to open this file','Rename it to helpers.js, which is clearer'],'What serves only orders goes with orders. What remains, truly common, is small and has a precise name. Do it gradually, when you pass that way.'))
q(Q('A Button component has 23 options, each added for one screen. What do you do?',['Separate the uses that do not go together','Add an option to deactivate the options','Forbid the screens to use this component','Write a manual of 23 pages for the team'],'Behind a single name hide several components: action, link, menu. A few repeated lines are better than an object that nobody dares to change.'),
  JV('The two values are equal. Should they be united in a single constant?','''
const VAT = 0.2
const SUMMER_DISCOUNT = 0.2
''',['No: they change for different reasons','Yes: 0.2 must be written only once','Yes, by naming it TWENTY_PERCENT','No: a constant must not be shared'],'On the day the discount goes to 0.3, the VAT must not follow. What counts is not the resemblance, but the reason to change.'))
CIRC='''
// a.js
import { b } from "./b.js"
export const a = "A" + b
// b.js
import { a } from "./a.js"
export const b = "B" + a
'''
q(JV('Two files import each other. What happens when a.js is started?',CIRC,['An error: a is read before it is ready','"AB" is displayed, then "BA" just after','An infinite loop between the two files','Nothing: the two values stay undefined'],'To prepare a.js, b.js is run first, and it needs a, which does not exist yet. With functions called later, the circle can work, until the day when someone moves a line.'),
  Q('Two files import each other because of a common function. What do you do?',['Put this function in a third file','Import it later, with a short delay','Copy the two files into a single one','Import it twice, in case one fails'],'The third knows neither of them, and the two know it: the arrows go down. If the two files cannot be separated in any way, perhaps they are only one.'))
node('cercle',{'a.js':'import { b } from "./b.js"\nexport const a = "A" + b','b.js':'import { a } from "./a.js"\nexport const b = "B" + a'},'a.js','ReferenceError')
WM='const load=()=>new Promise(r=>setTimeout(r,20));'
q(J('This server handles two visitors at the same moment. load() works, and does not touch user. What does it print?','''
let user = null
async function page(name) {
  user = name
  await load()
  console.log("Hello " + user)
}
page("Ana")
page("Tom")
''',['Hello Tom, Hello Tom','Hello Ana, Hello Tom','Hello Ana, Hello Ana','Hello null, Hello null'],'The variable belongs to the process, not to the visitor. While Ana waits for her data, Tom replaces it. In development, with a single visitor, everything looks correct.',pre=WM),
  JV('one.js and two.js each import box and add 1 to n. They load the same instance of box. What is n worth then?','''
// box.js
export const box = { n: 0 }
// one.js, and two.js as well
import { box } from "./box.js"
box.n++
''',['2: they share the same object','1: each of them has its own copy','0: an import cannot be changed','An error: box is a constant'],'box.js is evaluated only once, and both receive the same object. Practical for a connection to the database, dangerous for what belongs to one visitor.'))
node('module partagé',{'box.js':'export const box = { n: 0 }','one.js':'import { box } from "./box.js"\nbox.n++','two.js':'import { box } from "./box.js"\nbox.n++','m.js':'import "./one.js"\nimport "./two.js"\nimport { box } from "./box.js"\nconsole.log(box.n)'},'m.js','2')
TY='''
const list: string[] = []
const first = list[0]
console.log(first.toUpperCase())
'''
q(JV('TypeScript, with the strict option. What happens?',TY,['It compiles, then fails when it runs','It is refused: the list is empty','It compiles, and displays an empty line','It is refused: first has no type'],'By default, list[0] is considered to be a string, even though it may not exist. It is a choice of the language: practical, but false on that day.','typescript'),
  JV('The same kind of code, with strict and noUncheckedIndexedAccess. What does the type check say?',TY,['An error: first may be undefined','Nothing, and it then fails when it runs','Nothing, and it displays an empty line','An error: a list cannot be empty'],'The type becomes string or undefined, and the code must handle the second case. By default, TypeScript still writes the JavaScript: let the check block the release. Turned on from the start, this option costs little; on an old project, proceed by folder.','typescript'))
ts('index',TY,want='erreur TypeError');ts('index strict',TY,'--noUncheckedIndexedAccess',want='refusé TS18048')
q(Q('Four developers want to cut their site into six applications deployed separately. What do you ask first?',['What must be separate, and why?','Which framework for each of the six?','Why not eight, to be more flexible?','What will the six be called?'],'Teams that hinder each other, or a part to be isolated, can justify it. Without such a need, four people inherit versions, links and a common style to maintain.'),
  Q('Two teams block each other at each release, in the same project. What do you try before separating it?',['Clear borders and one owner per folder','Two copies of the project, side by side','One release per year, for the two teams','A single team, twice as large as before'],'Often, the blocking comes from a few shared files. Once the borders are clean, separating becomes simple, or useless. Without them, separating only moves the knots.'))
q(Q('A delivery price depends on 12 rules. How do you test it?',['Many quick cases, on the function alone','A journey in the browser for each case','One case only, the most frequent of all','By asking the customers to report errors'],'Each rule and each limit in a few milliseconds, without a page. One journey in the browser then checks that the price calculated is the one displayed.'),
  Q('900 tests of functions are green, and yet the "Pay" button does nothing. What was missing?',['A complete journey, in a real browser','900 more tests, on the same functions','A test on the color of the Pay button','A faster computer to run the 900 tests'],'Each part works, their assembly does not. A few journeys on what brings the business to life: search, log in, pay. Few, because they are slower.'))
q(JV('The page is redesigned: .btn-2 and .r3 no longer exist. Customers can still pay, but this test fails. Why?','''
await page.click(".btn-2 > span")
await expect(page.locator(".r3"))
  .toHaveText("Paid")
''',['It describes the code, not the service','It waits for too short a time','It must be started a second time','It lacks a check on the colors'],'.btn-2 and .r3 mean nothing to a customer. The test forbids tidying up without protecting the payment. Aim at the button "Pay" and the text "Paid".'),
  JV('The classes and the structure of the page change, the button is still called "Pay". What becomes of this test?','''
await page.getByRole("button",
  { name: "Pay" }).click()
await expect(
  page.getByText("Paid")
).toBeVisible()
''',['It still passes, and rightly so','It fails: the classes have changed','It passes, even without the button','It fails: getByRole needs a class'],'It asks for what a person looks for. If the button lost its name, it would fail, and it would be right: a screen reader would announce a button without saying what it does.'))
q(Q('200 tests each fail by chance 1 time in 100, independently of each other. What is the chance that a complete run is green?',['About 13%','About 99%','About 50%','About 1%'],'0.99 multiplied by itself 200 times. If one shared cause made them all fail together, the result would be different. A small irregularity in each test makes the whole useless: people end up no longer looking at the red.'),
  JV('This test fails from time to time. What do you change?','''
await pay.click()
await sleep(2000)
expect(await message()).toBe("Paid")
''',['Wait for the text, not for a duration','Wait for 5,000 ms instead of 2,000','Start the test again up to three times','Remove the expect, which often fails'],'2 seconds are too long on a good day, too short on a bad one. Waiting for the visible result is both faster and surer. Starting again would hide a possible real defect.'))
q(Q('All the tests pass with an imitation of the server. In production, the amount is displayed as "undefined". What is likely?',['The real server no longer matches it','The imitation was too slow to answer','The tests were run in the wrong order','The browser refuses the real server'],'A field was renamed, and the imitation kept the old name. It must be checked regularly against the real one: shared types, contract test, or a few tests with the true server.'),
  Q('Your tests go through the real site of a supplier, and fail when it is down. What do you do?',['Imitate it, and check it separately','Delete the tests that go through it','Ask it never to have a breakdown','Start the tests at a quieter time'],'Your tests must judge your code. A small separate check tells you whether the supplier still answers as expected. A passing breakdown need not block a release; a change that breaks payment must.'))
q(Q('Which decision deserves the most time before starting?',['The shape of the public addresses','The library for the test reports','The color of the secondary buttons','The name of an internal function'],'Addresses are in links, bookmarks and search engines: changing them is possible, but leaves work for years. The three others can be changed in an afternoon.'),
  Q('Nobody knows any more why this tool was chosen two years ago. What would have been enough?',['Ten lines: context, choice, price accepted','A complete manual on the tool, kept up to date','The name of the person who had decided on it','A vote of the whole team at each new version'],'With the context, we can see whether the reason still exists. If it has disappeared, changing becomes a simple decision. Without a trace, people keep it out of fear or replace it out of taste.'))
ok(.99**200,.134,.001)

case('The bakery and the application',
 JC('A bakery has a site of 8 pages: products, opening hours, a form for ordering cakes. It was built as an application in the browser. On a modest phone:','''
HTML received            2 KB, empty
script                 900 KB
first text visible     5.2 s
visits with one page     80%
''',[
  S('Someone shares the page of a cake in a messaging application. What will the preview probably show?',['Nothing about this cake','The photo, name and price','The form for ordering cakes','The opening hours of the shop'],'Most of the robots that prepare previews read the HTML received, without running the script. Here, it is empty.'),
  S('What change brings the most?',['Pages produced in advance, with their text','A second server, closer to the bakery','A script cut into ten files of 90 KB','A loading animation, while they wait'],'The text arrives with the first file, for people and for robots. Cutting the script would not avoid having to wait for it before reading.'),
  S('And the cake form, with its price calculated live?',['A script on this page, and only there','The whole application, as it was before','A form without any price, by principle','A phone call, instead of the form'],'One interactive zone does not make an application. The form is sent by the browser if the script is missing, and the price is recalculated by the server.')],
 'Eight people out of ten read one page. Build for them first.','text'),
 JC('A clinic schedule, behind a login. Everything is recalculated by the server, and the page reloads at each action:','''
actions per person per day      400
wait after each action        1.2 s
openings per day                  1
first display                 0.9 s
''',[
  S('How much time does each person spend waiting per day?',['8 minutes','48 seconds','20 minutes','1.2 seconds'],'400 × 1.2 = 480 seconds. The first display is excellent, but it takes place once a day.'),
  S('What do you propose?',['Handle the frequent actions in the page','Improve the first display even further','Reload the page only one time in two','Ask people to group their actions'],'Moving an appointment, filtering, opening a file: in the browser, with sending in the background and a clear handling of refusals. The figures say where the need is.'),
  S('Is it necessary to rewrite everything for the browser?',['No: start with the most frequent action','Yes: the two methods cannot be mixed','Yes: the server must not do any display','No: it is forbidden for medical software'],'The rarely opened pages, such as the settings, are fine as they are. One action improved, measured, then the next one. The mixture is normal.')],
 'The same criteria as for the bakery, the opposite answer: the use decides.','text'))
ok(400*1.2/60,8)

case('Hello, Tom',
 JC('A site in production. Ana writes: "At the top of the page, I read: Hello Tom." Nobody can reproduce it in development.','''
// session.js, on the server
let user = null
export async function start(req) {
  user = await findUser(req)
}
export const current = () => user
''',[
  S('After start(), each page waits for other data, then calls current(). Why did it never happen in development?',['There was only one visitor at a time','The development server has no memory','The name Tom was missing in development','Modules are read again at each request'],'Two visitors at the same moment are needed. Then the second one replaces the value while the first is waiting for the rest of the page.'),
  S('What is the correction?',['Pass the user, or tie it to the request','Put user back to null after each page','Replace let with a const at the top','Start one server for each visitor'],'A parameter, or a context of the request such as AsyncLocalStorage in Node. Putting it back to null would reduce the duration, not the mixture.'),
  S('Is it only a display defect?',['No: other data may follow the wrong user','Yes: only the first name is concerned here','Yes: each person keeps their own cookie','No: but only if Tom is an administrator'],'If current() is also used to look for orders, Ana can see or change those of Tom. Treat it as a leak: correct at once, then look for what was served.')],
 'On a server, a variable outside a function may be shared by several visitors.'),
 JC('A component displays the name of a member. db.user(id) also returns the internal notes. A security researcher writes: "I can read your internal notes about members."','''
export default async function Page() {
  const user = await db.user(id)
  return <Card user={user} />
}
// Card: "use client"
// it displays user.name
''',[
  S('Where did they find the notes?',['In the page received by the browser','In the database, through a flaw','In the source code of the server','In the name displayed by Card'],'The whole object was passed to a client component. It is written in the page to start it, whatever Card displays.'),
  S('What do you change today?',['Pass user.name, and not user','Hide the notes with a style','Add "use server" at the top of Card','Encrypt the name of the member'],'Only what is passed leaves. Then look for the other places where an entire object crosses, and warn those in charge: notes about people have been exposed.'),
  S('How do you prevent it from happening again?',['A function that gives only public fields','A comment "Beware" above each component','A yearly rereading of the whole project','A shorter list of the internal notes'],'getPublicUser() chooses the fields, and pages no longer touch the database directly. A test that looks for a forbidden word in the real response completes the protection.')],
 'What the page receives can be read by its visitor, displayed or not.'))
js('Hello Tom',X[-1]['code']['src'].replace('export ',''),'Tom Tom',pre='const findUser=async r=>r;var R=[];',post='const w=()=>new Promise(r=>setTimeout(r,20));for(const n of ["Ana","Tom"])start(n).then(w).then(()=>R.push(current()))',expr='R.join(" ")',wait=150)

case('Borrow, or do it yourself?',
 JC('A form asks for a date of birth. A developer proposes a calendar library:','''
library            95 KB, 23 packages
last version       26 months ago
keyboard           partly
year 1957          70 years to go back
''',[
  S('What do you think of a calendar for a date of birth?',['Typing it is faster than looking for it','It is ideal: everyone knows calendars','It is ideal, provided it is in color','It is needed, to avoid wrong dates'],'A calendar helps to choose a day close to today. A date of birth is known by heart: three fields, day, month and year, suit most people.'),
  S('Another form asks for a delivery day in the next two weeks. What do you look at first?',['The date field of the browser','The same library, a newer version','Three libraries, to be compared','A calendar written by the team'],'input type="date" with min and max: no weight, and the calendar of the device. It cannot easily block Sundays: the list of possible days, as simple buttons, may be better still.'),
  S('In what case would you accept a library here?',['A real need, not covered by the browser','A deadline that is too short to think','A more modern look on the home page','A colleague who already knows it well'],'For example price per night on each day of a hotel. Then compare: keyboard, weight, maintenance, exit. The last version two years ago is a bad sign, to be checked.')],
 'First the need, then the browser, then the library.','text'),
 JC('A security alert concerns a package of the project. Its author has announced that it is no longer maintained. The inventory:','''
package          text-tools
last version     3 years ago
used in          4 files
functions used   1, of 25 lines
''',[
  S('The flaw is in a function that you do not use. What do you do?',['Check that it is so, then plan the exit','Ignore the alert: it does not concern us','Switch off the site until it is corrected','Wait for the next version of the package'],'The urgency drops if the flaw really cannot be reached. But nobody maintains this package any more: do not count on a correction, neither for this flaw nor for the next one.'),
  S('How do you get out of it?',['Rewrite the 25 lines, with tests first','Install a similar one, of the same age','Copy the whole package into the project','Remove the feature from the 4 files'],'Write the tests on the present behavior, replace it, compare. Twenty-five lines understood by the team cost less than an abandoned package. Respect the licence if you copy some code.'),
  S('How do you avoid discovering such packages by chance?',['A regular review, with someone in charge','An alert for each package of the world','A ban on packages in all new projects','A new install of everything each morning'],'Unused, abandoned, or too heavy: a short review from time to time, and automatic alerts for vulnerabilities. A complete ban would make people rewrite encryption by hand.')],
 'A dependency is not finished when it is installed. It is then that it begins.','text'))

case('Where the border passes',
 JC('Next.js 16 application. After adding a menu that opens to the layout, which also shows an editor, the home page has gone from 120 to 640 KB of script. The change:','''
"use client"
import { useState } from "react"
import { Editor } from "./editor"
export function Layout({ page }) {
  const [open, setOpen] =
    useState(false)
  // menu, Editor, page
}
''',[
  S('Why such an increase?',['All that Layout imports goes with it','useState weighs more than 500 KB','The menu was drawn in high definition','React is now loaded a second time'],'The directive placed on the frame of the site carries along the imports that it uses, including the editor, which the home page never opens.'),
  S('Where do you place "use client"?',['In a Menu file, with its button only','In every file, to be more consistent','In the main page, instead of the frame','In no file: the menu would work alone'],'The state only serves the menu. The frame becomes a server component again, and the menu leaves for the browser. The editor, interactive, has its own directive.'),
  S('And the editor, used by 2% of visitors?',['Load it when it is opened','Load it before the menu','Load it once per hour','Load it for everyone, compressed'],'With import(), its code arrives on request. Show that it is opening, and provide for the case where the file does not arrive.')],
 'A directive of one line can move half of an application.'),
 JC('A cart. The types are correct, the compiler finds nothing to say, and yet the total is strange. The server sends { "price": "12.50" }.','''
type Item = { price: number }
const r = await fetch("/api/item")
const item: Item = await r.json()
console.log(item.price + 3)
''',[
  S('What is displayed?',['12.503','15.5','NaN','An error of type'],'price is a text: + sticks 3 to the end. The type Item is a promise made by the developer, and nobody has checked it.'),
  S('Why did TypeScript not see anything?',['It does not see what the server sends','It does not know how to check numbers','It only checks the names of the files','It was not started in this project'],'json() gives a value of type any, which accepts everything. The types have disappeared when the answer arrives.'),
  S('Where do you put the check?',['At the entrance, just after the reading','In each screen that displays a price','In the total, by adding a Number()','In the database, once per night'],'One place examines the answer, converts or refuses it. All the rest of the code can then trust the type. A Number() in the total would leave the other uses wrong.')],
 'Inside, types guide. At the border, only a check protects.','typescript'))
ts('prix','const fetch=async(u:string)=>({json:async():Promise<any>=>JSON.parse(\'{"price":"12.50"}\')});\n'+X[-1]['variants'][0]['code']['src']+'\nexport {}',want='12.503')

case('Green tests, unhappy customers',
 JC('A shop has not received a single order for three hours. And yet everything is green:','''
tests of functions      1,200   green
tests of components       300   green
journeys in a browser       0
last change      cookie banner
''',[
  S('On phones, the banner covers the "Pay" button. Which test would have seen it?',['A payment journey on a small screen','A test that the function pay() works','A test that the banner can be displayed','1,200 other tests of the same kind'],'Each part does its job. It is their meeting on a screen of 375 pixels that prevents payment. Browser test tools check that the button can receive the click.'),
  S('How many journeys do you add?',['A few, on what must not break','One for each of the 1,200 tests','One per page and per browser size','None: one breakdown is not a rule'],'Search, cart, payment, login: those that would cost most. They are slower and need more care, so each one must deserve its place.'),
  S('What would have shortened the three hours?',['An alert when orders drop','A test started every night','A second look at the banner','A message on the home page'],'No test foresees everything. Orders falling to zero in the middle of the day should wake someone up within minutes. Tests and monitoring complete each other.')],
 'Count the risks covered, not the tests.','text'),
 JC('Another team has only journeys. Each one fails by chance 2 times in 100, independently of the others, and people start them all again until they are green:','''
journeys                   40
duration              50 min
chance of failure      2% each
''',[
  S('What is the chance that a run is completely green, without any defect?',['About 45%','About 98%','About 80%','About 2%'],'0.98 multiplied by itself 40 times. More than one time in two, the red means nothing. On the day it does mean something, who will believe it?'),
  S('A journey fails, is started again, and passes. What do you know?',['Not whether it is the test or the site','That the test is bad and can be removed','That the site works, as it is green now','That the second run is the only true one'],'An order of arrival that varies can also affect customers, one time in fifty. Keep the trace of the failure and look at it before concluding.'),
  S('25 of the 40 check price rules. What do you do with them?',['Test these rules on the function alone','Start them again five times in a row','Run them on a computer twice as fast','Delete them: prices rarely change'],'The same cases then take milliseconds, without a network or a page. There remain fifteen journeys, whose hesitations can be repaired one after the other.')],
 'A test that nobody believes protects nothing.','text'))
ok(.98**40,.446,.001)

case('Two teams, one project',
 JC('Two teams share a project and complain that they are waiting for each other. A change to "shared" must be reread by both teams, the others by one. Someone proposes separating it into two applications. The last 100 changes:','''
touch only one team's folder     70
touch the "shared" folder        25
touch both teams' folders         5
''',[
  S('Where should you look first for the waiting?',['In the folder "shared"','In the 70 changes of one team','In the 5 that touch both','In the size of the project'],'Each change in it needs both teams. These figures count changes, not days: measure the waiting time to be sure.'),
  S('Would separating into two applications settle these 25 changes?',['No: the shared part would still be shared','Yes: each application would have its own','Yes: the two teams would no longer talk','No: there would be 25 more of them a month'],'It would become a package with versions, still reread by both teams, to be published and updated on each side. The waiting changes form, and copies begin to diverge.'),
  S('What do you do first?',['Look at what "shared" really contains','Count again after 100 more changes','Forbid changes to "shared" altogether','Give "shared" to the older of the teams'],'Often, much of it serves only one team and can go back there. What remains has an owner and a stable form. Then measure again: separating may have become useless.')],
 'Before moving the walls, look at who goes through which door.','text'),
 JC('A Form component is used by 14 screens. It has 23 options. History of the last month:','''
change asked for by     screens broken
login                                3
payment                              5
search                               2
''',[
  S('What do these figures say?',['Screens with no link are tied together','The three screens are badly written','The component still lacks some options','The team does not test search enough'],'Login, payment and search have different reasons to change. Because of a common component, each one can break the others.'),
  S('What do you propose?',['Small shared parts, forms kept separate','A second component, with the same options','A stop to all changes in the component','An option "legacy" for the old screens'],'Field, label and error message are truly common. The assembly belongs to each screen. A few lines are repeated, and a change to payment only touches payment.'),
  S('How do you get there without stopping everything?',['Screen by screen, payment first of all','All 14 screens during the next weekend','Only for the new screens of next year','By deleting Form, to see what breaks'],'The changes asked for by payment broke the most screens: it leaves first, with its tests. Form empties little by little, and disappears when nobody uses it any more. At each step, everything works.')],
 'A good common part is one that we rarely need to change.','text'))
if __name__=='__main__':
    measure()
    done('js-arch-1','js-pro','Architecture of web applications','Expert level, beyond JavaScript alone: server or browser, borders, dependencies, cutting a project, limits of types and choice of tests (React 19, Next.js 16)','js','js-w4','web-expert')
