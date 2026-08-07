import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { POST } from "../route"

const PROCESSING_DELAY_MS = 1500

function jsonRequest(body: unknown): Request {
  return new Request("http://localhost/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

async function invoke(request: Request) {
  const pending = POST(request)
  await vi.advanceTimersByTimeAsync(PROCESSING_DELAY_MS)
  return pending
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe("POST /api/analyze validation", () => {
  it.each([
    ["missing report", { mode: "patient", reportType: "lab" }],
    ["empty report", { report: "", mode: "patient", reportType: "lab" }],
    ["non-string report", { report: 42, mode: "patient", reportType: "lab" }],
    ["null report", { report: null, mode: "clinician", reportType: "radiology" }],
  ])("returns 400 for %s", async (_label, body) => {
    const response = await invoke(jsonRequest(body))

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ error: "Report text is required" })
  })

  it("returns 500 when the request body cannot be parsed", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    const broken = { json: () => Promise.reject(new Error("invalid json")) } as unknown as Request

    const response = await invoke(broken)

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: "Failed to analyze report" })
    expect(consoleError).toHaveBeenCalled()
  })
})

describe("POST /api/analyze patient mode", () => {
  it("returns the lab analysis for lab reports", async () => {
    const response = await invoke(jsonRequest({ report: "CBC results", mode: "patient", reportType: "lab" }))
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.summary).toContain("blood work")
    expect(body.findings).toHaveLength(5)
    expect(body.questionsToAsk).toHaveLength(4)
    expect(body).not.toHaveProperty("clinicalImpression")
  })

  it("returns the radiology analysis for any non-lab report type", async () => {
    const response = await invoke(jsonRequest({ report: "Chest X-Ray", mode: "patient", reportType: "radiology" }))
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.summary).toContain("imaging scan")
    expect(body.findings).toHaveLength(5)
    expect(body.questionsToAsk).toHaveLength(4)
  })

  it("falls back to the radiology analysis when reportType is omitted", async () => {
    const response = await invoke(jsonRequest({ report: "Some report", mode: "patient" }))
    const body = await response.json()

    expect(body.summary).toContain("imaging scan")
  })
})

describe("POST /api/analyze clinician mode", () => {
  it("returns the lab analysis for lab reports", async () => {
    const response = await invoke(jsonRequest({ report: "CBC results", mode: "clinician", reportType: "lab" }))
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.clinicalImpression).toContain("microcytic anemia")
    expect(body.criticalValues).toHaveLength(6)
    expect(body.differentials).toHaveLength(5)
    expect(body.suggestedActions).toHaveLength(7)
    expect(body.guidelines).toContain("ACC/AHA")
    expect(body).not.toHaveProperty("questionsToAsk")
  })

  it("returns the radiology analysis for radiology reports", async () => {
    const response = await invoke(jsonRequest({ report: "Chest X-Ray", mode: "clinician", reportType: "radiology" }))
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.clinicalImpression).toContain("Cardiomegaly")
    expect(body.criticalValues).toHaveLength(5)
    expect(body.differentials).toHaveLength(5)
    expect(body.suggestedActions).toHaveLength(7)
    expect(body.guidelines).toContain("RSNA")
  })

  it("treats any mode other than \"patient\" as clinician mode", async () => {
    const response = await invoke(jsonRequest({ report: "CBC results", reportType: "lab" }))
    const body = await response.json()

    expect(body.clinicalImpression).toContain("microcytic anemia")
  })

  it("returns every critical value with a parameter, value and reference range", async () => {
    const response = await invoke(jsonRequest({ report: "CBC results", mode: "clinician", reportType: "lab" }))
    const body = await response.json()

    for (const critical of body.criticalValues) {
      expect(critical).toEqual({
        parameter: expect.any(String),
        value: expect.any(String),
        reference: expect.any(String),
      })
    }
  })
})

describe("POST /api/analyze response shape", () => {
  it("responds with JSON content type", async () => {
    const response = await invoke(jsonRequest({ report: "CBC results", mode: "patient", reportType: "lab" }))

    expect(response.headers.get("content-type")).toContain("application/json")
  })

  it("does not resolve before the simulated processing delay elapses", async () => {
    let settled = false
    const pending = POST(jsonRequest({ report: "CBC results", mode: "patient", reportType: "lab" })).then((res) => {
      settled = true
      return res
    })

    await vi.advanceTimersByTimeAsync(PROCESSING_DELAY_MS - 1)
    expect(settled).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    await pending
    expect(settled).toBe(true)
  })
})
