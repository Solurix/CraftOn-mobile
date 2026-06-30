import { ApiClient, ApiError } from "../src/lib/api/client";

type FetchMock = jest.Mock<ReturnType<typeof fetch>, Parameters<typeof fetch>>;

function mockFetch(status: number, body: unknown): FetchMock {
  const fn = jest.fn(async () => ({
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
  })) as unknown as FetchMock;
  // @ts-expect-error override global for the test
  global.fetch = fn;
  return fn;
}

describe("ApiClient", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("builds the v1 URL, query params, and bearer header", async () => {
    const fetchMock = mockFetch(200, []);
    const api = new ApiClient("tok-123");
    await api.jobs({ trade: "大工", prefecture: undefined, sort: "date" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/api/v1/jobs");
    expect(String(url)).toContain("trade=");
    expect(String(url)).toContain("sort=date");
    // undefined query values are dropped
    expect(String(url)).not.toContain("prefecture=");
    expect((init as RequestInit).headers).toMatchObject({
      Authorization: "Bearer tok-123",
    });
  });

  it("surfaces the {error:{code,message}} envelope as ApiError", async () => {
    mockFetch(403, { error: { code: "visa_gate", message: "visa expired" } });
    const api = new ApiClient("tok");
    await expect(api.apply("job-1")).rejects.toMatchObject({
      name: "ApiError",
      status: 403,
      code: "visa_gate",
      message: "visa expired",
    });
  });

  it("maps a thrown fetch to a network ApiError", async () => {
    global.fetch = jest.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    const api = new ApiClient(null);
    await expect(api.jobs()).rejects.toBeInstanceOf(ApiError);
    await expect(api.jobs()).rejects.toMatchObject({ code: "network_error" });
  });
});
