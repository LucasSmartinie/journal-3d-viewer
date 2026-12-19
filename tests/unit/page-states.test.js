import { describe, expect, it } from "vitest";
import {
  classifyLoadError,
  isAcceptedModelPath,
  loadErrorMessageKey,
  pageViewState,
  validateModelSrc,
} from "../../src/core/page-rules.js";

/** Same shape as three's FileLoader HttpError: an Error with the fetch `response` attached. */
class HttpError extends Error {
  constructor(message, response) {
    super(message);
    this.response = response;
  }
}

const httpError = (status, statusText = "") =>
  new HttpError(`fetch for "http://localhost:30000/x.glb" responded with ${status}: ${statusText}`, {
    status,
    statusText,
    url: "http://localhost:30000/x.glb",
  });

describe("isAcceptedModelPath", () => {
  it("accepts .glb and .gltf files", () => {
    expect(isAcceptedModelPath("models/ship.glb")).toBe(true);
    expect(isAcceptedModelPath("models/ship.gltf")).toBe(true);
  });

  it("ignores the case of the extension", () => {
    expect(isAcceptedModelPath("models/SHIP.GLB")).toBe(true);
    expect(isAcceptedModelPath("models/Ship.GlTf")).toBe(true);
  });

  it("accepts a query string or hash after the extension", () => {
    expect(isAcceptedModelPath("models/ship.glb?v=3")).toBe(true);
    expect(isAcceptedModelPath("https://cdn.example.com/ship.gltf?X-Amz-Signature=abc&x=1")).toBe(true);
    expect(isAcceptedModelPath("models/ship.glb#node")).toBe(true);
    expect(isAcceptedModelPath("models/ship.glb?v=1#node")).toBe(true);
  });

  it("accepts relative Data paths and absolute http(s) URLs from any origin", () => {
    expect(isAcceptedModelPath("worlds/my-world/assets/ship.glb")).toBe(true);
    expect(isAcceptedModelPath("modules/some-module/models/a b/ship.glb")).toBe(true);
    expect(isAcceptedModelPath("https://my-bucket.s3.amazonaws.com/ship.glb")).toBe(true);
    expect(isAcceptedModelPath("https://assets.forge-vtt.com/abc123/ship.glb")).toBe(true);
    expect(isAcceptedModelPath("http://example.org/ship.gltf")).toBe(true);
  });

  it("rejects other extensions, no extension and a fake .glb", () => {
    expect(isAcceptedModelPath("models/ship.fbx")).toBe(false);
    expect(isAcceptedModelPath("models/ship")).toBe(false);
    expect(isAcceptedModelPath("models/ship.glb.txt")).toBe(false);
    expect(isAcceptedModelPath("https://example.org/ship.fbx?file=ship.glb")).toBe(false);
  });

  // F2 decision 03 changed the F1 rule: .obj is now an accepted model file.
  it("accepts .obj paths (F2)", () => {
    expect(isAcceptedModelPath("models/ship.obj")).toBe(true);
    expect(isAcceptedModelPath("a/b.OBJ?x=1")).toBe(true);
    expect(isAcceptedModelPath("https://example.org/ship.obj?file=ship.glb")).toBe(true);
  });

  it("rejects an empty or absent path", () => {
    expect(isAcceptedModelPath("")).toBe(false);
    expect(isAcceptedModelPath(undefined)).toBe(false);
    expect(isAcceptedModelPath(null)).toBe(false);
  });
});

describe("validateModelSrc", () => {
  it("allows an empty or absent src (a new page has no file yet)", () => {
    expect(validateModelSrc("")).toBeNull();
    expect(validateModelSrc(null)).toBeNull();
    expect(validateModelSrc(undefined)).toBeNull();
  });

  it("allows accepted model paths", () => {
    expect(validateModelSrc("models/ship.glb")).toBeNull();
    expect(validateModelSrc("https://cdn.example.com/ship.GLTF?v=2")).toBeNull();
  });

  it("returns the translation key for a rejected extension", () => {
    expect(validateModelSrc("models/ship.fbx")).toBe("JOURNAL3D.Page.Src.Invalid");
    expect(validateModelSrc("models/ship")).toBe("JOURNAL3D.Page.Src.Invalid");
  });
});

describe("pageViewState", () => {
  it("is empty when there is no src, whatever else is set (no WebGL is created)", () => {
    expect(pageViewState({ src: "" })).toBe("empty");
    expect(pageViewState({ src: null })).toBe("empty");
    expect(pageViewState({})).toBe("empty");
    expect(pageViewState({ src: "", loading: true })).toBe("empty");
    expect(pageViewState({ src: "", error: "notFound" })).toBe("empty");
  });

  it("is loading while the file downloads", () => {
    expect(pageViewState({ src: "a.glb", loading: true })).toBe("loading");
  });

  it("is error when loading failed", () => {
    expect(pageViewState({ src: "a.glb", loading: false, error: "invalid" })).toBe("error");
    expect(pageViewState({ src: "a.glb", error: new Error("boom") })).toBe("error");
  });

  it("is ready when the model loaded without error", () => {
    expect(pageViewState({ src: "a.glb", loading: false, error: null })).toBe("ready");
    expect(pageViewState({ src: "a.glb" })).toBe("ready");
  });
});

describe("pageViewState for active viewers (ticket 14)", () => {
  it("is blocked while the page waits for an active viewer slot (Carregar aqui)", () => {
    expect(pageViewState({ src: "a.glb", blocked: true })).toBe("blocked");
  });

  it("is contextLost when the browser dropped the WebGL context (Recarregar)", () => {
    expect(pageViewState({ src: "a.glb", contextLost: true })).toBe("contextLost");
  });

  it("is still empty without a file, whatever the active viewer state", () => {
    expect(pageViewState({ src: "", blocked: true })).toBe("empty");
    expect(pageViewState({ src: "", contextLost: true })).toBe("empty");
  });

  it("is ready when not blocked and the context is fine", () => {
    expect(pageViewState({ src: "a.glb", blocked: false, contextLost: false })).toBe("ready");
  });
});

describe("classifyLoadError", () => {
  it("classifies HTTP 404 and 410 from three's FileLoader as notFound", () => {
    expect(classifyLoadError(httpError(404, "Not Found"))).toBe("notFound");
    expect(classifyLoadError(httpError(410, "Gone"))).toBe("notFound");
  });

  it("accepts a plain object with a status", () => {
    expect(classifyLoadError({ status: 404 })).toBe("notFound");
    expect(classifyLoadError({ status: 403 })).toBe("blocked");
  });

  it("classifies a network-level fetch TypeError (CORS or offline) as blocked", () => {
    expect(classifyLoadError(new TypeError("Failed to fetch"))).toBe("blocked");
    expect(classifyLoadError(new TypeError("NetworkError when attempting to fetch resource."))).toBe(
      "blocked",
    );
    expect(classifyLoadError(new TypeError("Load failed"))).toBe("blocked");
  });

  it("classifies HTTP 401 and 403 as blocked", () => {
    expect(classifyLoadError(httpError(401, "Unauthorized"))).toBe("blocked");
    expect(classifyLoadError(httpError(403, "Forbidden"))).toBe("blocked");
  });

  it("classifies glTF parse errors and other HTTP failures as invalid", () => {
    expect(classifyLoadError(new SyntaxError("Unexpected token 'g', \"glTF\" is not valid JSON"))).toBe(
      "invalid",
    );
    expect(
      classifyLoadError(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported.")),
    ).toBe("invalid");
    expect(classifyLoadError(new Error("Unexpected token < in JSON at position 0"))).toBe("invalid");
    expect(classifyLoadError(httpError(500, "Internal Server Error"))).toBe("invalid");
    expect(classifyLoadError(new TypeError("Cannot read properties of undefined (reading 'scenes')"))).toBe(
      "invalid",
    );
  });

  it("classifies unknown values, null and undefined as invalid", () => {
    expect(classifyLoadError(null)).toBe("invalid");
    expect(classifyLoadError(undefined)).toBe("invalid");
    expect(classifyLoadError("something broke")).toBe("invalid");
    expect(classifyLoadError(42)).toBe("invalid");
    expect(classifyLoadError({})).toBe("invalid");
  });
});

describe("loadErrorMessageKey", () => {
  it("gives each error kind its own translation key", () => {
    expect(loadErrorMessageKey("notFound")).toBe("JOURNAL3D.Viewer.Error.NotFound");
    expect(loadErrorMessageKey("blocked")).toBe("JOURNAL3D.Viewer.Error.Blocked");
    expect(loadErrorMessageKey("invalid")).toBe("JOURNAL3D.Viewer.Error.Invalid");
  });
});
