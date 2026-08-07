import { describe, expect, it } from "vitest"

import Loading from "../loading"

describe("Loading", () => {
  it("renders nothing", () => {
    expect(Loading()).toBeNull()
  })
})
