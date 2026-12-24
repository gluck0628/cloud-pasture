// orders-and-quests.js — festival wool orders: what to shear, where to
// deliver it, and what finishing an order unlocks.
// One job: the task chain that sends the player across the whole valley.
"use strict";

// Orders grow harder by colour spread: early wool grazes near the start,
// later orders force a full valley crossing before dusk.
const ORDER_BOOK = [
  { title: "Festival Scarves", needs: { pink: 2, yellow: 1 }, deliverTo: "barn",
    reward: "Barn gate shortcut opens" },
  { title: "Pinewatch Blankets", needs: { sky: 2, teal: 2 }, deliverTo: "festival",
    reward: "Fordbridge lanterns lit" },
  { title: "Windmill Banners", needs: { cream: 2, red: 2, pink: 1 }, deliverTo: "festival",
    reward: "Grand festival finale" },
];

function createQuestState() {
  return {
    orderIndex: 0,
    basket: {},            // colour id -> yarn balls carried
    delivered: 0,
    score: 0,
    styleYarn: 0,
    message: "",
    messageTimer: 0,
    finished: false,
    won: false,
  };
}

function currentOrder(quest) {
  return ORDER_BOOK[Math.min(quest.orderIndex, ORDER_BOOK.length - 1)];
}

function basketCount(quest, color) { return quest.basket[color] || 0; }

// A shorn sheep only helps if its colour is still needed; spare yarn is
// worth a little score so no shear ever feels wasted.
function addYarnToBasket(quest, color) {
  const order = currentOrder(quest);
  const needed = order.needs[color] || 0;
  if (basketCount(quest, color) < needed) {
    quest.basket[color] = basketCount(quest, color) + 1;
    quest.score += 100;
    return "needed";
  }
  quest.score += 25;
  return "spare";
}

function orderIsComplete(quest) {
  const order = currentOrder(quest);
  return Object.entries(order.needs)
    .every(([color, count]) => basketCount(quest, color) >= count);
}

// Delivery happens by skiing into the landmark clearing with a full
// basket. Returns true when an order was handed in.
function tryDeliverOrder(quest, player) {
  if (quest.finished || !orderIsComplete(quest)) return false;
  const order = currentOrder(quest);
  const place = landmarkById(order.deliverTo);
  if (Math.hypot(player.x - place.x, player.y - place.y) > 190) return false;
  quest.delivered += 1;
  quest.score += 500;
  quest.basket = {};
  quest.orderIndex += 1;
  if (quest.orderIndex >= ORDER_BOOK.length) {
    quest.finished = true;
    quest.won = true;
    quest.message = "Festival ready before dusk!";
  } else {
    quest.message = order.reward;
  }
  quest.messageTimer = 3.2;
  return true;
}

// Dusk is the clock: light fades, the valley cools, and the run ends
// when the festival lanterns take over. No wall of snow, just evening.
function createDuskClock(seconds) {
  return { total: seconds, left: seconds };
}
function updateDuskClock(clock, quest, dt) {
  if (quest.finished) return;
  clock.left -= dt;
  if (clock.left <= 0) {
    clock.left = 0;
    quest.finished = true;
    quest.won = quest.delivered >= 2;
    quest.message = quest.won ? "Lanterns lit — good herding!" : "Dusk fell on the valley";
    quest.messageTimer = 4;
  }
}
function duskFraction(clock) { return 1 - clock.left / clock.total; }
