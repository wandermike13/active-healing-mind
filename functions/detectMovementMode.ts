import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req: Request) => {
  const base44 = createClientFromRequest(req);
  let body: any = {};
  try {
    body = await req.json();
  } catch {}

  const { speedKmh, pedometerActive } = body;

  if (speedKmh === undefined || speedKmh === null) {
    return new Response(
      JSON.stringify({ success: false, error: "Missing required parameter: speedKmh" }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const speed = Number(speedKmh);
  const pedometer = Boolean(pedometerActive);

  let mode = "stationary";
  let confidence = 0.5;

  if (speed === 0) {
    mode = "stationary";
    confidence = 1.0;
  } else if (pedometer && speed < 8) {
    mode = "walking";
    confidence = 0.9;
  } else if (speed >= 8 && speed < 20) {
    mode = "jogging";
    confidence = 0.85;
  } else if (speed >= 20 && speed <= 35) {
    mode = "cycling";
    confidence = 0.8;
  } else if (!pedometer && speed > 5) {
    mode = "vehicle";
    confidence = 0.9;
  } else {
    // Fallback classification logic
    if (speed < 8) {
      mode = "walking";
      confidence = 0.6;
    } else if (speed > 35) {
      mode = "vehicle";
      confidence = 0.7;
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      mode,
      confidence
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
});
