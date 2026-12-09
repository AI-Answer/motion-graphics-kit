// Cut the main subject (a person, a product) out of a photo with macOS Vision, on this computer.
//   cutout in.jpg out.png [--bust]
// Writes a PNG with alpha, cropped to the subject. --bust also cuts below the chest (head and shoulders).
// Prints one JSON line: {"w":..,"h":..,"face":{"x":..,"y":..,"w":..,"h":..}} in output pixels, top-left origin
// (face is null when no face is found). Needs macOS 14 or later. assets.mjs compiles and calls this.
import Foundation
import Vision
import CoreImage

let a = CommandLine.arguments
guard a.count >= 3, let src = CIImage(contentsOf: URL(fileURLWithPath: a[1]), options: [.applyOrientationProperty: true]) else {
  FileHandle.standardError.write("usage: cutout in.jpg out.png [--bust]\n".data(using: .utf8)!); exit(1)
}
let bust = a.contains("--bust")
let img = src.transformed(by: CGAffineTransform(translationX: -src.extent.minX, y: -src.extent.minY))
let W = Int(img.extent.width), H = Int(img.extent.height)
let handler = VNImageRequestHandler(ciImage: img)
let maskReq = VNGenerateForegroundInstanceMaskRequest(), faceReq = VNDetectFaceRectanglesRequest()
do { try handler.perform([maskReq, faceReq]) } catch { FileHandle.standardError.write("vision failed: \(error)\n".data(using: .utf8)!); exit(3) }
guard let r = maskReq.results?.first, !r.allInstances.isEmpty else { FileHandle.standardError.write("no subject found\n".data(using: .utf8)!); exit(2) }
let buf = try r.generateMaskedImage(ofInstances: r.allInstances, from: handler, croppedToInstancesExtent: false)
let masked = CIImage(cvPixelBuffer: buf)
let ctx = CIContext(), cs = CGColorSpace(name: CGColorSpace.sRGB)!

// bounding box of visible pixels (top-left origin)
var px = [UInt8](repeating: 0, count: W * H * 4)
ctx.render(masked, toBitmap: &px, rowBytes: W * 4, bounds: CGRect(x: 0, y: 0, width: W, height: H), format: .RGBA8, colorSpace: cs)
var x0 = W, y0 = H, x1 = -1, y1 = -1
for y in 0..<H { for x in 0..<W where px[(y * W + x) * 4 + 3] > 12 { if x < x0 { x0 = x }; if x > x1 { x1 = x }; if y < y0 { y0 = y }; if y > y1 { y1 = y } } }
guard x1 > x0, y1 > y0 else { FileHandle.standardError.write("empty mask\n".data(using: .utf8)!); exit(2) }

// the largest face, in top-left pixels
var face: CGRect? = nil
if let fs = faceReq.results, let f = fs.max(by: { $0.boundingBox.width < $1.boundingBox.width }) {
  let b = f.boundingBox
  face = CGRect(x: b.minX * CGFloat(W), y: (1 - b.maxY) * CGFloat(H), width: b.width * CGFloat(W), height: b.height * CGFloat(H))
}
if bust, let f = face { y1 = min(y1, Int(f.maxY + f.height * 2.4)) }

// crop (CI uses a bottom-left origin)
let crop = CGRect(x: x0, y: H - 1 - y1, width: x1 - x0 + 1, height: y1 - y0 + 1)
let out = masked.cropped(to: crop).transformed(by: CGAffineTransform(translationX: -crop.minX, y: -crop.minY))
try ctx.writePNGRepresentation(of: out, to: URL(fileURLWithPath: a[2]), format: .RGBA8, colorSpace: cs)
var fj = "null"
if let f = face { fj = String(format: "{\"x\":%d,\"y\":%d,\"w\":%d,\"h\":%d}", Int(f.minX) - x0, Int(f.minY) - y0, Int(f.width), Int(f.height)) }
print("{\"w\":\(Int(crop.width)),\"h\":\(Int(crop.height)),\"face\":\(fj)}")
