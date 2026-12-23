const { EventEmitter } = require("events");

const matchEvents = new EventEmitter();
matchEvents.setMaxListeners(500);

module.exports = matchEvents;
