import test from "node:test";
import assert from "node:assert";
import mongoose from "mongoose";

// Import models
import Tour from "../models/Tour.js";
import Booking from "../models/Booking.js";
import Expanse from "../models/Expanse.js";
import Notes from "../models/Note.js";
import CheckedPoint from "../models/checkedPoints.js";

// Import controllers
import { getExpanses } from "../controllers/expanse.controller.js";
import { createNotes } from "../controllers/notes.controller.js";
import { addCheckedPoint } from "../controllers/checkedPoint.controller.js";

// Helper function to mock res
function mockResponse() {
  const res = {
    statusCode: null,
    jsonData: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.jsonData = data;
      return this;
    }
  };
  return res;
}

test("getExpanses - tour not found", async () => {
  // Mock Tour.findOne to return null
  const originalFindOne = Tour.findOne;
  Tour.findOne = () => ({
    select: () => Promise.resolve(null)
  });

  const req = { query: { id: "65c3b28b6d4b2e88a0e8d06b" } };
  const res = mockResponse();

  try {
    await getExpanses(req, res);
    assert.strictEqual(res.statusCode, 404);
    assert.strictEqual(res.jsonData, "Tour not found");
  } finally {
    Tour.findOne = originalFindOne;
  }
});

test("getExpanses - tour exists, no bookings, no expenses", async () => {
  const originalFindOne = Tour.findOne;
  const originalCount = Booking.countDocuments;
  const originalFind = Expanse.find;
  const originalAggregate = Expanse.aggregate;

  Tour.findOne = () => ({
    select: () => Promise.resolve({ tour_cost: "5000" })
  });
  Booking.countDocuments = () => Promise.resolve(0);
  Expanse.find = () => Promise.resolve([]);
  Expanse.aggregate = () => Promise.resolve([]);

  const req = { query: { id: "65c3b28b6d4b2e88a0e8d06b" } };
  const res = mockResponse();

  try {
    await getExpanses(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.jsonData.budget, 0);
    assert.strictEqual(res.jsonData.balance, 0);
    assert.deepStrictEqual(res.jsonData.spent, []);
  } finally {
    Tour.findOne = originalFindOne;
    Booking.countDocuments = originalCount;
    Expanse.find = originalFind;
    Expanse.aggregate = originalAggregate;
  }
});

test("getExpanses - tour exists, 2 bookings, no expenses (NaN bug test)", async () => {
  const originalFindOne = Tour.findOne;
  const originalCount = Booking.countDocuments;
  const originalFind = Expanse.find;
  const originalAggregate = Expanse.aggregate;

  Tour.findOne = () => ({
    select: () => Promise.resolve({ tour_cost: "5000" })
  });
  Booking.countDocuments = () => Promise.resolve(2);
  Expanse.find = () => Promise.resolve([]);
  Expanse.aggregate = () => Promise.resolve([]); // Returns empty array since no expenses matched

  const req = { query: { id: "65c3b28b6d4b2e88a0e8d06b" } };
  const res = mockResponse();

  try {
    await getExpanses(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.jsonData.budget, 10000);
    // Correct balance calculation should not result in NaN -> 0
    assert.strictEqual(res.jsonData.balance, 10000);
  } finally {
    Tour.findOne = originalFindOne;
    Booking.countDocuments = originalCount;
    Expanse.find = originalFind;
    Expanse.aggregate = originalAggregate;
  }
});

test("getExpanses - tour exists, 2 bookings, 3000 spent", async () => {
  const originalFindOne = Tour.findOne;
  const originalCount = Booking.countDocuments;
  const originalFind = Expanse.find;
  const originalAggregate = Expanse.aggregate;

  Tour.findOne = () => ({
    select: () => Promise.resolve({ tour_cost: "5000" })
  });
  Booking.countDocuments = () => Promise.resolve(2);
  Expanse.find = () => Promise.resolve([{ amount: "3000" }]);
  Expanse.aggregate = () => Promise.resolve([{ spent: 3000 }]);

  const req = { query: { id: "65c3b28b6d4b2e88a0e8d06b" } };
  const res = mockResponse();

  try {
    await getExpanses(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.jsonData.budget, 10000);
    assert.strictEqual(res.jsonData.balance, 7000);
  } finally {
    Tour.findOne = originalFindOne;
    Booking.countDocuments = originalCount;
    Expanse.find = originalFind;
    Expanse.aggregate = originalAggregate;
  }
});

test("getExpanses - tour exists, 2 bookings, over budget spent", async () => {
  const originalFindOne = Tour.findOne;
  const originalCount = Booking.countDocuments;
  const originalFind = Expanse.find;
  const originalAggregate = Expanse.aggregate;

  Tour.findOne = () => ({
    select: () => Promise.resolve({ tour_cost: "5000" })
  });
  Booking.countDocuments = () => Promise.resolve(2);
  Expanse.find = () => Promise.resolve([{ amount: "12000" }]);
  Expanse.aggregate = () => Promise.resolve([{ spent: 12000 }]);

  const req = { query: { id: "65c3b28b6d4b2e88a0e8d06b" } };
  const res = mockResponse();

  try {
    await getExpanses(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.jsonData.budget, 10000);
    assert.strictEqual(res.jsonData.balance, -2000);
  } finally {
    Tour.findOne = originalFindOne;
    Booking.countDocuments = originalCount;
    Expanse.find = originalFind;
    Expanse.aggregate = originalAggregate;
  }
});

test("createNotes - should await save and respond with 201", async () => {
  const originalSave = Notes.prototype.save;
  let saveCalled = false;
  Notes.prototype.save = async function() {
    saveCalled = true;
    return Promise.resolve(this);
  };

  const req = {
    body: {
      tourId: "65c3b28b6d4b2e88a0e8d06b",
      title: "Packing List",
      content: "Don't forget boots."
    }
  };
  const res = mockResponse();

  try {
    await createNotes(req, res);
    assert.strictEqual(saveCalled, true);
    assert.strictEqual(res.statusCode, 201);
    assert.strictEqual(res.jsonData.title, "Packing List");
  } finally {
    Notes.prototype.save = originalSave;
  }
});

test("addCheckedPoint - should await save and respond with 201", async () => {
  const originalSave = CheckedPoint.prototype.save;
  const originalFindOne = CheckedPoint.findOne;
  
  let saveCalled = false;
  CheckedPoint.prototype.save = async function() {
    saveCalled = true;
    return Promise.resolve(this);
  };
  CheckedPoint.findOne = () => Promise.resolve(null); // Not already created

  const req = {
    body: {
      email: "test@example.com",
      checkPointId: "65c3b28b6d4b2e88a0e8d06b"
    }
  };
  const res = mockResponse();

  try {
    await addCheckedPoint(req, res);
    assert.strictEqual(saveCalled, true);
    assert.strictEqual(res.statusCode, 201);
    assert.strictEqual(res.jsonData.email, "test@example.com");
  } finally {
    CheckedPoint.prototype.save = originalSave;
    CheckedPoint.findOne = originalFindOne;
  }
});
