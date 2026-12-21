import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { buildShowroomRoomUrl, sanitizeImageUrl } from "./url.ts";

describe("sh UI URL helpers", () => {
  it("allows only https SHOWROOM image hosts", () => {
    assert.equal(
      sanitizeImageUrl("https://static.showroom-live.com/image/room/cover/a.png?v=1"),
      "https://static.showroom-live.com/image/room/cover/a.png?v=1",
    );
    assert.equal(
      sanitizeImageUrl("https://image.showroom-cdn.com/foo.png"),
      "https://image.showroom-cdn.com/foo.png",
    );
    assert.equal(sanitizeImageUrl("http://static.showroom-live.com/a.png"), undefined);
    assert.equal(sanitizeImageUrl("https://evil.example.com/pixel.png"), undefined);
    assert.equal(sanitizeImageUrl("https://showroom-live.com.evil.example/a.png"), undefined);
    assert.equal(sanitizeImageUrl("javascript:alert(1)"), undefined);
    assert.equal(sanitizeImageUrl("data:image/svg+xml,<svg/>"), undefined);
    assert.equal(sanitizeImageUrl(undefined), undefined);
  });

  it("validates and encodes SHOWROOM room url_key", () => {
    assert.equal(
      buildShowroomRoomUrl("HANNA_whsp"),
      "https://www.showroom-live.com/r/HANNA_whsp",
    );
    assert.equal(buildShowroomRoomUrl("../admin"), undefined);
    assert.equal(buildShowroomRoomUrl("foo?redirect=evil"), undefined);
    assert.equal(buildShowroomRoomUrl("foo#bar"), undefined);
    assert.equal(buildShowroomRoomUrl(".."), undefined);
    assert.equal(buildShowroomRoomUrl("."), undefined);
    assert.equal(buildShowroomRoomUrl(""), undefined);
    assert.equal(buildShowroomRoomUrl(undefined), undefined);
  });
});
