// The story of Lumen: 8 levels × 3 stages. Each stage's tests are JSON data
// shared by every language; starter code is generated from the signature.
// Content rules: docs/specs/levels/stages.md ("Story").
// The shapes are checked against ChallengeTests (packages/domain) by
// tests/integration/story.test.ts; apps don't import the domain package
// except web (ADR-0009).

type ValueType = "int" | "bool" | "string" | "int[]" | "string[]" | "map<string,int>";
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

type ChallengeTestsInput = {
  functionName: string;
  signature: { params: { name: string; type: ValueType }[]; returns: ValueType };
  cases: { args: Json[]; expected: Json }[];
};

export interface StageContent {
  title: string;
  storyText: string;
  outroText: string;
  codingChallenge: string;
  challengeTests: ChallengeTestsInput;
}

export interface LevelContent {
  order: number;
  title: string;
  concept: string;
  storyText: string;
  stages: [StageContent, StageContent, StageContent];
}

const int = "int" as const;
const bool = "bool" as const;
const str = "string" as const;
const ints = "int[]" as const;
const strs = "string[]" as const;
const map = "map<string,int>" as const;

export const STORY: LevelContent[] = [
  {
    order: 1,
    title: "The City Gate",
    concept: "Functions and strings",
    storyText:
      "Lumen is a city that runs on code: its lanterns, bridges and shop scales all obey small spells written as functions. Something called the Hush is erasing those spells, and the districts are going dark one by one. A note slipped under your door said only: \"Come to the gate. Bring your keyboard.\"",
    stages: [
      {
        title: "A Proper Greeting",
        storyText:
          "Bram the gate guard squints at you through the bars. \"The greeting spell's gone — I can't let anyone in without it, rules are rules.\" A clockwork sparrow lands on your shoulder. \"I'm Pip,\" it chirps. \"Fix his spell and we're in.\"",
        outroText:
          "\"Hello, Bram!\" booms from the gate, and Bram grins for the first time all week. The gate creaks — then stops halfway. \"It's stuck,\" Bram sighs. \"It only opens for a proper shout.\"",
        codingChallenge:
          'Write the function greet(name). It returns a greeting for that name.\nExample: greet("Ada") returns "Hello, Ada!"',
        challengeTests: {
          functionName: "greet",
          signature: { params: [{ name: "name", type: str }], returns: str },
          cases: [
            { args: ["Ada"], expected: "Hello, Ada!" },
            { args: ["Bram"], expected: "Hello, Bram!" },
            { args: ["World"], expected: "Hello, World!" },
          ],
        },
      },
      {
        title: "Open Up!",
        storyText:
          "The old gate is half deaf. Pip flutters up to the rusted horn on the wall. \"It needs the password in capital letters, with an exclamation mark. Gates are dramatic like that.\"",
        outroText:
          "\"OPEN!\" The horn blares, birds scatter, and the gate swings wide. Bram hands you a blank visitor's pass. \"Write your full name on it,\" he says. \"The pass spell's broken too, of course.\"",
        codingChallenge:
          'Write the function shout(word). It returns the word in capital letters with "!" on the end.\nExample: shout("open") returns "OPEN!"',
        challengeTests: {
          functionName: "shout",
          signature: { params: [{ name: "word", type: str }], returns: str },
          cases: [
            { args: ["open"], expected: "OPEN!" },
            { args: ["Lumen"], expected: "LUMEN!" },
            { args: ["hi"], expected: "HI!" },
          ],
        },
      },
      {
        title: "The Visitor's Pass",
        storyText:
          "The pass glows faintly, waiting for a name. \"First name, a space, then last name,\" Bram says. \"Miss the space and it'll call you something ridiculous.\"",
        outroText:
          "Your name shimmers onto the pass and you step inside Lumen. The streets are already dimming. Pip lands on a torn page stuck to the gate — a single spiral is drawn on it. \"I've seen that before,\" Pip whispers. \"Coin Street. Let's go.\"",
        codingChallenge:
          'Write the function full_name(first, last). It joins the two names with one space.\nExample: full_name("Ada", "Lovelace") returns "Ada Lovelace"',
        challengeTests: {
          functionName: "full_name",
          signature: { params: [{ name: "first", type: str }, { name: "last", type: str }], returns: str },
          cases: [
            { args: ["Ada", "Lovelace"], expected: "Ada Lovelace" },
            { args: ["Grace", "Hopper"], expected: "Grace Hopper" },
            { args: ["Pip", "Sparrow"], expected: "Pip Sparrow" },
          ],
        },
      },
    ],
  },
  {
    order: 2,
    title: "Coin Street",
    concept: "Numbers and arithmetic",
    storyText:
      "Coin Street should be loud with bargaining, but the shop scales have gone silent. Without them nobody can pay for lantern oil — and without oil, the street goes dark tonight.",
    stages: [
      {
        title: "Two Purses",
        storyText:
          "Mira the shopkeeper empties two purses onto her counter. \"My adding spell vanished this morning,\" she says. \"I can't even count what a customer hands me.\"",
        outroText:
          "The scale clicks and shows the total. Mira claps. \"Now the hard part — travelers pay in gold and silver, and the scale only understands silver.\"",
        codingChallenge: "Write the function add(a, b). It returns the two numbers added together.\nExample: add(2, 3) returns 5",
        challengeTests: {
          functionName: "add",
          signature: { params: [{ name: "a", type: int }, { name: "b", type: int }], returns: int },
          cases: [
            { args: [2, 3], expected: 5 },
            { args: [-2, 5], expected: 3 },
            { args: [0, 0], expected: 0 },
          ],
        },
      },
      {
        title: "Gold Into Silver",
        storyText:
          "\"One gold coin is worth ten silver,\" Mira explains, holding one up to the dim light. A line of travelers is forming, all clutching mixed coins.",
        outroText:
          "Coins clink, the line moves, and oil starts flowing into lanterns. Then a family of five arrives with one big bag of coins. \"Split it fairly,\" they beg. \"We're traveling separately.\"",
        codingChallenge:
          "Write the function total_coins(gold, silver). One gold is worth 10 silver. Return the total value in silver.\nExample: total_coins(2, 5) returns 25",
        challengeTests: {
          functionName: "total_coins",
          signature: { params: [{ name: "gold", type: int }, { name: "silver", type: int }], returns: int },
          cases: [
            { args: [2, 5], expected: 25 },
            { args: [0, 7], expected: 7 },
            { args: [3, 0], expected: 30 },
          ],
        },
      },
      {
        title: "A Fair Share",
        storyText:
          "Coins can't be cut in half. \"Everyone gets the same whole number,\" Mira says, \"and I keep the leftovers for the lantern fund.\"",
        outroText:
          "Every traveler leaves with a fair share, and Coin Street glows again. Mira pulls you aside. \"Last night I saw a cloaked figure crossing the bridge. It drew a spiral on my door.\" Pip's gears whir nervously.",
        codingChallenge:
          "Write the function share(coins, people). Return how many whole coins each person gets (round down).\nExample: share(17, 5) returns 3",
        challengeTests: {
          functionName: "share",
          signature: { params: [{ name: "coins", type: int }, { name: "people", type: int }], returns: int },
          cases: [
            { args: [17, 5], expected: 3 },
            { args: [20, 4], expected: 5 },
            { args: [3, 4], expected: 0 },
          ],
        },
      },
    ],
  },
  {
    order: 3,
    title: "The Even Bridge",
    concept: "Conditions and booleans",
    storyText:
      "The only way across the river is the Even Bridge: a path of numbered stones. Only even stones are safe. The Hush has scrambled the stones' memory, and the river below is very cold.",
    stages: [
      {
        title: "Safe Stones",
        storyText:
          "Old Tamsin, the bridge keeper, taps a stone with her cane. \"Every stone used to know if it was even. Now they've forgotten. Teach them again, or nobody crosses.\"",
        outroText:
          "The even stones light up a soft blue. Tamsin nods. \"Good. But zero and the negative stones are cracked — step only on stones that are even and above zero.\"",
        codingChallenge:
          "Write the function is_even(n). Return true when n is even and false when it is odd.\nExample: is_even(4) returns true",
        challengeTests: {
          functionName: "is_even",
          signature: { params: [{ name: "n", type: int }], returns: bool },
          cases: [
            { args: [0], expected: true },
            { args: [2], expected: true },
            { args: [3], expected: false },
            { args: [-4], expected: true },
          ],
        },
      },
      {
        title: "Cracked Stones",
        storyText:
          "Halfway across, a stone marked 0 crumbles into the water. \"Even isn't enough,\" Tamsin calls. \"The stone has to be bigger than zero, too.\"",
        outroText:
          "You hop from safe stone to safe stone. At the last gap, two stones wobble side by side. \"Always take the bigger one,\" Tamsin shouts. \"The small ones sink!\"",
        codingChallenge:
          "Write the function is_safe(n). Return true only when n is even and greater than 0.\nExample: is_safe(6) returns true, is_safe(0) returns false",
        challengeTests: {
          functionName: "is_safe",
          signature: { params: [{ name: "n", type: int }], returns: bool },
          cases: [
            { args: [6], expected: true },
            { args: [0], expected: false },
            { args: [-2], expected: false },
            { args: [7], expected: false },
          ],
        },
      },
      {
        title: "The Last Leap",
        storyText: "Two stones bob in the current. You get one jump. Pip covers its eyes with a wing.",
        outroText:
          "You land on the far bank, soaked to the knees but safe. Pip peeks out and gasps: on this side of the river the lanterns are going out — faster now, one after another, up the hill toward the Lantern Path.",
        codingChallenge:
          "Write the function bigger(a, b). Return the larger of the two numbers. If they are equal, return either.\nExample: bigger(3, 8) returns 8",
        challengeTests: {
          functionName: "bigger",
          signature: { params: [{ name: "a", type: int }, { name: "b", type: int }], returns: int },
          cases: [
            { args: [3, 8], expected: 8 },
            { args: [10, 2], expected: 10 },
            { args: [-5, -1], expected: -1 },
            { args: [4, 4], expected: 4 },
          ],
        },
      },
    ],
  },
  {
    order: 4,
    title: "The Lantern Path",
    concept: "Loops",
    storyText:
      "The Lantern Path winds up the hill, a hundred lanterns long. Its lamplighting loop has broken: only the first lantern lights, then everything stops.",
    stages: [
      {
        title: "Counting Lanterns",
        storyText:
          "Twin lamplighters Ash and Ember argue at the bottom of the hill. \"The loop should count every lantern from 1 up to the last one,\" Ash says. \"It counts to 1 and quits,\" Ember groans.",
        outroText:
          "Lantern after lantern flickers on up the hill. Ember cheers — then frowns at the oil gauge. \"We'll need to know how much oil all of them burn together.\"",
        codingChallenge:
          "Write the function count_up(n). Return a list of the numbers from 1 to n, in order. If n is 0, return an empty list.\nExample: count_up(4) returns [1, 2, 3, 4]",
        challengeTests: {
          functionName: "count_up",
          signature: { params: [{ name: "n", type: int }], returns: ints },
          cases: [
            { args: [4], expected: [1, 2, 3, 4] },
            { args: [1], expected: [1] },
            { args: [0], expected: [] },
          ],
        },
      },
      {
        title: "Oil for the Night",
        storyText:
          "Lantern 1 burns 1 drop of oil, lantern 2 burns 2, lantern 3 burns 3, and so on. \"Add them all up,\" Ash says, \"or we'll run dry before midnight.\"",
        outroText:
          "The oil is measured and the whole hill glows. Then the lanterns at the top start going out again. \"The Hush is working backwards!\" Ember shouts. \"Relight them from the top down!\"",
        codingChallenge:
          "Write the function sum_to(n). Return 1 + 2 + … + n. If n is 0, return 0.\nExample: sum_to(4) returns 10",
        challengeTests: {
          functionName: "sum_to",
          signature: { params: [{ name: "n", type: int }], returns: int },
          cases: [
            { args: [4], expected: 10 },
            { args: [1], expected: 1 },
            { args: [0], expected: 0 },
            { args: [10], expected: 55 },
          ],
        },
      },
      {
        title: "From the Top",
        storyText: "You race to the top of the hill. The darkness is creeping down; you'll have to light lanterns counting down to meet it.",
        outroText:
          "The last lantern flares and lights up an old map painted on the hillside wall. Someone has scratched a fresh circle around the Scribes' Hall — and beside it, that spiral again.",
        codingChallenge:
          "Write the function countdown(n). Return a list of the numbers from n down to 1. If n is 0, return an empty list.\nExample: countdown(3) returns [3, 2, 1]",
        challengeTests: {
          functionName: "countdown",
          signature: { params: [{ name: "n", type: int }], returns: ints },
          cases: [
            { args: [3], expected: [3, 2, 1] },
            { args: [1], expected: [1] },
            { args: [0], expected: [] },
          ],
        },
      },
    ],
  },
  {
    order: 5,
    title: "The Scribes' Hall",
    concept: "Working with text",
    storyText:
      "Inside the Scribes' Hall, books are rewriting themselves into nonsense. Quill, a nervous young scribe, is trying to hold a whole shelf closed with both arms.",
    stages: [
      {
        title: "Missing Vowels",
        storyText:
          "\"The Hush steals vowels first,\" Quill stammers. \"If we can count them, the books remember they had them.\"",
        outroText:
          "Vowels flutter back onto the pages like moths. Quill exhales. \"Oh no — now the titles are back to front.\"",
        codingChallenge:
          'Write the function count_vowels(text). Return how many vowels (a, e, i, o, u — upper or lower case) are in the text.\nExample: count_vowels("Lumen") returns 2',
        challengeTests: {
          functionName: "count_vowels",
          signature: { params: [{ name: "text", type: str }], returns: int },
          cases: [
            { args: ["Lumen"], expected: 2 },
            { args: ["AEIOU"], expected: 5 },
            { args: ["rhythm"], expected: 0 },
            { args: [""], expected: 0 },
          ],
        },
      },
      {
        title: "Back to Front",
        storyText: "Every book title now reads backwards: \"pmal\", \"tekram\", \"larips\". Quill looks like he might cry.",
        outroText:
          "Titles flip the right way round. On the highest shelf, one book glows: its title reads the same forwards and backwards. \"A palindrome lock,\" Quill breathes. \"Only a palindrome opens it.\"",
        codingChallenge:
          'Write the function reverse_word(word). Return the word with its letters in reverse order.\nExample: reverse_word("lamp") returns "pmal"',
        challengeTests: {
          functionName: "reverse_word",
          signature: { params: [{ name: "word", type: str }], returns: str },
          cases: [
            { args: ["lamp"], expected: "pmal" },
            { args: ["a"], expected: "a" },
            { args: ["Pip"], expected: "piP" },
            { args: [""], expected: "" },
          ],
        },
      },
      {
        title: "The Palindrome Lock",
        storyText:
          "The glowing book is locked. \"It opens for words that read the same both ways — and it doesn't care about capital letters,\" Quill says.",
        outroText:
          "The lock clicks. Inside is a single note in faded ink: \"The loop must never stop.\" It's signed with the spiral. Quill drops the book. \"Who would want the Hush to keep going?\"",
        codingChallenge:
          'Write the function is_palindrome(word). Return true when the word reads the same forwards and backwards, ignoring capital letters.\nExample: is_palindrome("Level") returns true',
        challengeTests: {
          functionName: "is_palindrome",
          signature: { params: [{ name: "word", type: str }], returns: bool },
          cases: [
            { args: ["Level"], expected: true },
            { args: ["racecar"], expected: true },
            { args: ["lamp"], expected: false },
            { args: ["a"], expected: true },
          ],
        },
      },
    ],
  },
  {
    order: 6,
    title: "The Night Market",
    concept: "Lists",
    storyText:
      "The Night Market is Lumen's busiest place — or was. Price lists have gone muddled, stalls are packing up, and Juno, the market boss, says that if it closes before dawn it never opens again.",
    stages: [
      {
        title: "The Shopping Basket",
        storyText:
          "A customer holds out a basket and a crumpled list of prices. \"How much is all of it?\" Juno taps her foot. \"Quickly, please.\"",
        outroText: "The stallholder rings it up and the first sale of the night goes through. Juno almost smiles. \"Now find me the cheapest thing in the market. Customers want bargains.\"",
        codingChallenge: "Write the function total_price(prices). Return the sum of every price in the list. An empty list costs 0.\nExample: total_price([3, 4, 5]) returns 12",
        challengeTests: {
          functionName: "total_price",
          signature: { params: [{ name: "prices", type: ints }], returns: int },
          cases: [
            { args: [[3, 4, 5]], expected: 12 },
            { args: [[10]], expected: 10 },
            { args: [[]], expected: 0 },
          ],
        },
      },
      {
        title: "Bargain Hunting",
        storyText: "Juno spreads out every stall's price list. \"Find the lowest price. I'll put it on the sign out front.\"",
        outroText:
          "The bargain sign goes up and customers flood back in. A child asks a stallholder for a glowing marble. \"Have we got any?\" the stallholder mutters, digging through a long list.",
        codingChallenge:
          "Write the function cheapest(prices). Return the smallest price in the list. The list always has at least one price.\nExample: cheapest([7, 2, 9]) returns 2",
        challengeTests: {
          functionName: "cheapest",
          signature: { params: [{ name: "prices", type: ints }], returns: int },
          cases: [
            { args: [[7, 2, 9]], expected: 2 },
            { args: [[5]], expected: 5 },
            { args: [[-1, 4, -3]], expected: -3 },
          ],
        },
      },
      {
        title: "In Stock?",
        storyText: "\"Check the list,\" the stallholder says, handing it over. \"If marble's on it, we have one.\"",
        outroText:
          "The marble is found, the child beams, and the whole market hums back to life. Juno presses a brass key into your hand. \"For the Map Room. You'll need it.\" She lowers her voice. \"And whatever you find there — don't trust the spiral.\"",
        codingChallenge:
          'Write the function in_stock(items, item). Return true when item is in the list items, otherwise false.\nExample: in_stock(["lamp", "marble"], "marble") returns true',
        challengeTests: {
          functionName: "in_stock",
          signature: { params: [{ name: "items", type: strs }, { name: "item", type: str }], returns: bool },
          cases: [
            { args: [["lamp", "marble"], "marble"], expected: true },
            { args: [["lamp", "oil"], "map"], expected: false },
            { args: [[], "lamp"], expected: false },
          ],
        },
      },
    ],
  },
  {
    order: 7,
    title: "The Map Room",
    concept: "Dictionaries",
    storyText:
      "Juno's key opens the Map Room, where the cartographer Senna keeps every route in Lumen. The maps are fading, and the way to the Library is almost gone.",
    stages: [
      {
        title: "How Far?",
        storyText:
          "Senna keeps distances in a book: each place's name next to how many steps away it is. \"Look up a place for me,\" she says. \"If it's not in the book, say -1.\"",
        outroText: "Distances snap back onto the maps. Senna frowns at a faded label. \"Some names are smudged. If we count each letter, the map can fill in the rest.\"",
        codingChallenge:
          'Write the function distance(places, place). places maps names to distances. Return the distance for place, or -1 if it isn\'t there.\nExample: distance({"bridge": 4}, "bridge") returns 4',
        challengeTests: {
          functionName: "distance",
          signature: { params: [{ name: "places", type: map }, { name: "place", type: str }], returns: int },
          cases: [
            { args: [{ bridge: 4, market: 9 }, "bridge"], expected: 4 },
            { args: [{ bridge: 4, market: 9 }, "market"], expected: 9 },
            { args: [{ bridge: 4 }, "library"], expected: -1 },
          ],
        },
      },
      {
        title: "Smudged Names",
        storyText:
          "\"The map remembers a name if it knows how many of each letter it had,\" Senna explains, handing you a magnifying glass.",
        outroText:
          "The smudged names reappear, one letter at a time. The last route on the map points straight at the Library. \"Which way is shortest?\" Senna asks. \"We can't afford to get lost now.\"",
        codingChallenge:
          'Write the function count_letters(word). Return a dictionary that maps each letter in the word to how many times it appears.\nExample: count_letters("pip") returns {"p": 2, "i": 1}',
        challengeTests: {
          functionName: "count_letters",
          signature: { params: [{ name: "word", type: str }], returns: map },
          cases: [
            { args: ["pip"], expected: { p: 2, i: 1 } },
            { args: ["lamp"], expected: { l: 1, a: 1, m: 1, p: 1 } },
            { args: [""], expected: {} },
          ],
        },
      },
      {
        title: "The Shortest Way",
        storyText: "Senna lays out every route to the Library with its number of steps. \"Pick the route with the fewest steps.\"",
        outroText:
          "The shortest route runs through the Library's sealed back door. Pip goes very quiet. \"I know that door,\" it says at last. \"I was built behind it.\"",
        codingChallenge:
          'Write the function closest(routes). routes maps route names to steps. Return the name with the fewest steps. If routes is empty, return an empty string.\nExample: closest({"hill": 12, "river": 5}) returns "river"',
        challengeTests: {
          functionName: "closest",
          signature: { params: [{ name: "routes", type: map }], returns: str },
          cases: [
            { args: [{ hill: 12, river: 5 }], expected: "river" },
            { args: [{ market: 3, bridge: 8, gate: 6 }], expected: "market" },
            { args: [{}], expected: "" },
          ],
        },
      },
    ],
  },
  {
    order: 8,
    title: "The Library Heart",
    concept: "Putting it all together",
    storyText:
      "Behind the sealed door is the heart of the Library, where the very first spell was written. A painted portrait on the wall clears its throat. It's the first codewright — the one who built Pip.",
    stages: [
      {
        title: "The Vault Code",
        storyText:
          "\"A hundred years ago I started a loop to keep Lumen safe,\" the portrait says, \"and locked it in this vault. The code is written in digits joined by dashes.\" Pip reads it out: 4-7-1.",
        outroText:
          "The digits glow in the air above the vault. \"The vault also checks the code's sum,\" the portrait warns, \"so nobody can guess their way in.\"",
        codingChallenge:
          'Write the function vault_digits(code). code is digits joined by "-". Return the digits as a list of whole numbers. An empty code gives an empty list.\nExample: vault_digits("4-7-1") returns [4, 7, 1]',
        challengeTests: {
          functionName: "vault_digits",
          signature: { params: [{ name: "code", type: str }], returns: ints },
          cases: [
            { args: ["4-7-1"], expected: [4, 7, 1] },
            { args: ["9"], expected: [9] },
            { args: [""], expected: [] },
          ],
        },
      },
      {
        title: "The Checksum",
        storyText:
          "\"Multiply each digit by its position, counting from 1, and add them up,\" the portrait says. \"If the vault agrees, it opens.\"",
        outroText:
          "The vault swings open. Inside, a loop of light spins and spins — it has been running for a hundred years. \"That's the Hush,\" the portrait says quietly. \"I told it to keep going until Lumen was perfect. It never stops — and it's eating the city to keep going.\"",
        codingChallenge:
          "Write the function checksum(digits). Multiply each digit by its position (the first is position 1) and return the total. An empty list gives 0.\nExample: checksum([4, 7, 1]) returns 4 + 14 + 3 = 21",
        challengeTests: {
          functionName: "checksum",
          signature: { params: [{ name: "digits", type: ints }], returns: int },
          cases: [
            { args: [[4, 7, 1]], expected: 21 },
            { args: [[9]], expected: 9 },
            { args: [[]], expected: 0 },
            { args: [[1, 1, 1, 1]], expected: 10 },
          ],
        },
      },
      {
        title: "Break the Loop",
        storyText:
          "The loop adds its steps over and over, cycling through them, forever. \"Give it a limit,\" Pip says, its voice small. \"Count how many steps it takes to go past it — and if it never can, stop it anyway.\"",
        outroText:
          "The loop of light slows, flickers and stops. Silence — then a sound like a city taking a breath. Lantern by lantern, district by district, Lumen lights up. The portrait smiles. Pip lands on your shoulder. \"Same time tomorrow?\" it chirps. \"I hear there's a second city.\"",
        codingChallenge:
          "Write the function break_loop(steps, limit). Keep adding the numbers in steps, starting again from the first when you reach the end, until the total is greater than limit. Return how many numbers you added. Steps are never negative. If steps is empty or every step is 0, the total can never pass the limit: return -1.\nExample: break_loop([1, 2, 3], 10) returns 6 (1, 3, 6, 7, 9, 12)",
        challengeTests: {
          functionName: "break_loop",
          signature: { params: [{ name: "steps", type: ints }, { name: "limit", type: int }], returns: int },
          cases: [
            { args: [[1, 2, 3], 10], expected: 6 },
            { args: [[5], 12], expected: 3 },
            { args: [[10], 5], expected: 1 },
            { args: [[0, 0], 5], expected: -1 },
            { args: [[], 3], expected: -1 },
          ],
        },
      },
    ],
  },
];
