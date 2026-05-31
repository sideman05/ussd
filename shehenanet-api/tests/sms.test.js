const { parseSmsCommand, helpMessage } = require("../src/modules/sms/sms.parser");

describe("sms parser", () => {
  test("parses YES command", () => {
    expect(parseSmsCommand(" yes sn204 ")).toEqual({ type: "YES", code: "SN204" });
  });

  test("parses delivery command", () => {
    expect(parseSmsCommand("DELIVER SN204 8392")).toEqual({ type: "DELIVER", code: "SN204", otp: "8392" });
  });

  test("parses availability area", () => {
    expect(parseSmsCommand("AVAILABLE Kariakoo Market")).toEqual({ type: "AVAILABLE", currentArea: "Kariakoo Market" });
  });

  test("returns help for empty text", () => {
    expect(parseSmsCommand("")).toEqual({ type: "HELP" });
    expect(helpMessage()).toContain("YES SN204");
  });
});
