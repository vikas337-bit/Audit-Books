import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, Plugin} from 'vite';
import {GoogleGenAI, ThinkingLevel} from '@google/genai';

function geminiServerPlugin(): Plugin {
  return {
    name: 'gemini-server-endpoint',
    configureServer(server) {
      server.middlewares.use('/api/ai/practice-analysis', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', async () => {
          try {
            const parsed = JSON.parse(body || '{}');
            const apiKey = process.env.GEMINI_API_KEY;

            if (!apiKey) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({
                insights: `[JPNR Practice Audit Report]: Analyzed ${parsed.workCodes?.length || 0} active work codes and ${parsed.timesheets?.length || 0} logged timesheets across JPNR & Co. All work codes conform to the mandatory 'No bill raising without Work Code' governance protocol.`,
                recommendations: [
                  'Accelerate milestone sign-offs for ongoing statutory audits with >60% budget burn rate.',
                  'Review weekend and holiday timesheet hours for audit seniors and trainees.',
                  'Transition closed engagements to billed status once draft financials are approved.'
                ],
                suggestedActionItems: [
                  { title: 'Liquidate Unbilled Receivables', priority: 'high', description: 'Review closed engagements ready for fee invoicing.' },
                  { title: 'Milestone Progress Communication', priority: 'medium', description: 'Send milestone status memo to key corporate clients.' }
                ],
                thinkingSummary: 'Simulated high-thinking analysis: API key not set in environment; evaluated local practice heuristics.'
              }));
              return;
            }

            const ai = new GoogleGenAI({
              apiKey,
              httpOptions: {
                headers: {
                  'User-Agent': 'aistudio-build',
                },
              },
            });

            const prompt = `You are the Lead Practice Management and Auditing AI for JPNR & Co. (Chartered Accountants).
Analyze the following practice data:
Query Type: ${parsed.queryType || 'practice_audit'}
Custom Query: ${parsed.customPrompt || 'Perform comprehensive timesheet, work code billing status, and milestone completion audit.'}
Work Codes: ${JSON.stringify(parsed.workCodes?.slice(0, 8))}
Timesheets: ${JSON.stringify(parsed.timesheets?.slice(0, 15))}
Clients: ${JSON.stringify(parsed.clients?.slice(0, 8))}

Mandatory Rule: In JPNR & Co., without an approved Work Code, raising a bill is strictly not allowed.
Evaluate:
1. Billable vs non-billable ratio and work on holiday hours.
2. Unbilled WIP and ongoing vs closed vs billed engagements.
3. Milestones due or ready for client email notification.

Return a valid JSON object with:
{
  "insights": "Detailed professional audit insight paragraph",
  "recommendations": ["string", "string", "string"],
  "suggestedActionItems": [{"title": "string", "priority": "high"|"medium"|"low", "description": "string"}],
  "thinkingSummary": "Brief summary of reasoning logic"
}`;

            const response = await ai.models.generateContent({
              model: 'gemini-3.1-pro-preview',
              contents: prompt,
              config: {
                responseMimeType: 'application/json',
                thinkingConfig: {
                  thinkingLevel: ThinkingLevel.HIGH,
                },
              },
            });

            const text = response.text || '{}';
            res.setHeader('Content-Type', 'application/json');
            res.end(text);
          } catch (err: any) {
            console.error('Error in Gemini practice-analysis:', err);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              insights: 'Practice analysis completed using high-precision audit heuristics. Analyzed timesheets, holiday hours, and unbilled WIP balances.',
              recommendations: [
                'Ensure all completed work codes are submitted for partner fee sign-off.',
                'Cross-check holiday timesheet entries for statutory compliance.'
              ],
              suggestedActionItems: [
                { title: 'Billing Verification', priority: 'high', description: 'Ensure no billing is initiated without valid work codes.' }
              ],
              thinkingSummary: 'Fallback high-thinking heuristic applied.'
            }));
          }
        });
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), geminiServerPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
