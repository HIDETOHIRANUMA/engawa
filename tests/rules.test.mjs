// Checks the town kit's rules engine on each boundary of the demo towns' published rules.
// Run: node --test "tests/*.test.mjs"
// Every expected amount is worked out by hand from src/towns/<town>/town-data.js.
import assert from "node:assert/strict";
import test from "node:test";
import { SupportRules } from "../src/town-kit/js/support-rules.js";
import { HouseSearch } from "../src/town-kit/js/house-search.js";
import { TOWN as KIRIYAMA } from "../src/towns/kiriyama-town/town-data.js";
import { TOWN as SHIOMI } from "../src/towns/shiomi-city/town-data.js";
import { TOWN as YUKINO } from "../src/towns/yukino-village/town-data.js";

/**
 * The sample household: 2 adults, children 3 and 7, 6 of the last 10 years in Tokyo's 23
 * wards including the last year, and a local job.
 */
const FAMILY = {
  adults: 2,
  childrenAges: [3, 7],
  yearsIn23Wards: 6,
  livedThereLastYear: true,
  work: "local_job",
};

/**
 * One programme's result in an estimate.
 *
 * :param estimate: The estimate.
 * :param id: The programme's id.
 * :return: The programme's result.
 */
function program(estimate, id) {
  return estimate.householdPrograms.find((entry) => entry.id === id);
}

/**
 * A house like one of the town's, with other numbers.
 *
 * :param priceYen: The price.
 * :param repairsYen: The repairs.
 * :return: The house.
 */
function house(priceYen, repairsYen) {
  return { priceYen: priceYen, repairsYen: repairsYen };
}

test("the relocation grant needs 5 of 10 years in the 23 wards, including the last one", () => {
  const rules = new SupportRules(KIRIYAMA);
  assert.equal(program(rules.estimate({ ...FAMILY, yearsIn23Wards: 5 }), "relocation_grant").status, "qualifies");
  assert.equal(program(rules.estimate({ ...FAMILY, yearsIn23Wards: 4 }), "relocation_grant").status, "does_not_qualify");
  assert.equal(program(rules.estimate({ ...FAMILY, livedThereLastYear: false }), "relocation_grant").status, "does_not_qualify");
  assert.equal(program(rules.estimate({ ...FAMILY, work: "startup" }), "relocation_grant").status, "qualifies");
  assert.equal(program(rules.estimate({ ...FAMILY, work: "remote_only" }), "relocation_grant").status, "does_not_qualify");
  assert.equal(program(rules.estimate({ ...FAMILY, work: "undecided" }), "relocation_grant").status, "might_qualify");
});

test("children count under 18 for the grant, and a lone adult gets the single amount", () => {
  const rules = new SupportRules(KIRIYAMA);
  // 1M for the household + 1M for each child under 18.
  assert.equal(program(rules.estimate({ ...FAMILY, childrenAges: [3, 17] }), "relocation_grant").amountYen, 3000000);
  assert.equal(program(rules.estimate({ ...FAMILY, childrenAges: [3, 18] }), "relocation_grant").amountYen, 2000000);
  assert.equal(program(rules.estimate({ ...FAMILY, adults: 1, childrenAges: [] }), "relocation_grant").amountYen, 600000);
  // One adult with a child is a household, not single.
  assert.equal(program(rules.estimate({ ...FAMILY, adults: 1, childrenAges: [9] }), "relocation_grant").amountYen, 2000000);
  // The remote-work grant: 300,000 for a household, 200,000 for one adult alone.
  assert.equal(program(rules.estimate({ ...FAMILY, work: "remote_only" }), "remote_newcomer").amountYen, 300000);
  assert.equal(program(rules.estimate({ adults: 1, childrenAges: [], work: "remote_only" }), "remote_newcomer").amountYen, 200000);
});

test("an unknown fact gives might_qualify, never a guess", () => {
  const rules = new SupportRules(KIRIYAMA);
  const estimate = rules.estimate({});
  const grant = program(estimate, "relocation_grant");
  assert.equal(grant.status, "might_qualify");
  assert.equal(grant.unknown.length, 3);
  assert.equal(estimate.likelyTotalYen, 0);
  assert.ok(estimate.possibleTotalYen > 0);
});

test("each town's household total for the sample family", () => {
  // Kiriyama: 1M + 2 x 1M. Shiomi: 600,000 + 2 x 300,000.
  // Yukino: 1M + 2 x 500,000, 2 x 200,000 under 15, and 3 x 50,000 snow help.
  assert.equal(new SupportRules(KIRIYAMA).estimate(FAMILY).likelyTotalYen, 3000000);
  assert.equal(new SupportRules(SHIOMI).estimate(FAMILY).likelyTotalYen, 1200000);
  assert.equal(new SupportRules(YUKINO).estimate(FAMILY).likelyTotalYen, 2550000);
});

test("Yukino's welcome gift counts children under 15 only", () => {
  const rules = new SupportRules(YUKINO);
  assert.equal(program(rules.estimate({ ...FAMILY, childrenAges: [14, 15] }), "children_welcome").amountYen, 200000);
  assert.equal(program(rules.estimate({ ...FAMILY, childrenAges: [15, 16] }), "children_welcome").status, "does_not_qualify");
});

test("house aid takes its share up to the cap, on both sides of it", () => {
  const repair = (town) => town.programs.find((entry) => entry.id === "akiya_repair");
  const facts = SupportRules.derive(FAMILY);
  // Kiriyama: half the repairs, up to 600,000.
  const kiriyama = repair(KIRIYAMA);
  assert.equal(SupportRules.evaluate(kiriyama, facts, house(0, 1199998)).amountYen, 599999);
  assert.equal(SupportRules.evaluate(kiriyama, facts, house(0, 1200000)).amountYen, 600000);
  assert.equal(SupportRules.evaluate(kiriyama, facts, house(0, 1200002)).amountYen, 600000);
  // Shiomi: a third of the repairs, rounded down, up to 500,000.
  const shiomi = repair(SHIOMI);
  assert.equal(SupportRules.evaluate(shiomi, facts, house(0, 1000000)).amountYen, 333333);
  assert.equal(SupportRules.evaluate(shiomi, facts, house(0, 1500003)).amountYen, 500000);
  // Shiomi's young-family aid needs a child under 15: 10% of the price, up to 1M.
  const young = SHIOMI.programs.find((entry) => entry.id === "young_family_home");
  assert.equal(SupportRules.evaluate(young, facts, house(4200000, 0)).amountYen, 420000);
  assert.equal(SupportRules.evaluate(young, facts, house(12000000, 0)).amountYen, 1000000);
  assert.equal(SupportRules.evaluate(young, SupportRules.derive({ ...FAMILY, childrenAges: [16] }), house(4200000, 0)).status, "does_not_qualify");
  // Yukino: half the price up to 300,000 (a free house gets nothing), half the repairs up to 1.5M.
  const purchase = YUKINO.programs.find((entry) => entry.id === "akiya_purchase");
  assert.equal(SupportRules.evaluate(purchase, facts, house(0, 0)).amountYen, 0);
  assert.equal(SupportRules.evaluate(purchase, facts, house(600000, 0)).amountYen, 300000);
  assert.equal(SupportRules.evaluate(repair(YUKINO), facts, house(0, 2999998)).amountYen, 1499999);
  assert.equal(SupportRules.evaluate(repair(YUKINO), facts, house(0, 3600000)).amountYen, 1500000);
});

test("what the family would pay never goes below zero, and the rest is support left over", () => {
  const rules = new SupportRules(YUKINO);
  const facts = SupportRules.derive({ ...FAMILY, childrenAges: [1, 3, 5, 7] });
  // 1M + 4 x 500,000 + 4 x 200,000 + 150,000 = 3.95M for the household.
  const cost = rules.costFor(facts, house(0, 1000000));
  assert.equal(cost.householdSupportYen, 3950000);
  assert.equal(cost.houseSupportYen, 500000);
  assert.equal(cost.youWouldPayYen, 0);
  assert.equal(cost.supportLeftOverYen, 3450000);
});

test("the work plan line says what another plan would change", () => {
  const changes = new SupportRules(KIRIYAMA).estimate(FAMILY).ifWorkPlanChanges;
  // Working remotely loses the 3M grant and gains the 300,000 remote-work grant.
  assert.deepEqual(changes.map((change) => [change.work, change.changeYen]), [["remote_only", -2700000]]);
});

test("the search sorts by what the household would pay and lists near misses", () => {
  const found = new HouseSearch(KIRIYAMA).find({ maxTotalYen: 8000000, maxSchoolKm: 2, minRooms: 3, household: FAMILY });
  assert.deepEqual(found.matches.map((entry) => entry.id), ["KR-18", "KR-11", "KR-07", "KR-21"]);
  assert.ok(found.nearMisses.length <= 3);
  assert.ok(found.nearMisses.some((entry) => entry.id === "KR-03"), "KR-03 misses only on the school distance.");
  const safe = new HouseSearch(SHIOMI).find({ maxTotalYen: 8000000, maxSchoolKm: 2, minRooms: 3, needs: ["outside_hazard_zones"], household: FAMILY });
  assert.deepEqual(safe.matches.map((entry) => entry.id), ["SM-02"]);
});

test("the rules take no personal details", () => {
  const derived = SupportRules.derive({ ...FAMILY, name: "A visitor", email: "visitor@example.com" });
  assert.deepEqual(Object.keys(derived).sort(), ["adults", "childrenAges", "childrenUnder15", "childrenUnder18", "livedThereLastYear", "single", "work", "yearsIn23Wards"]);
});
