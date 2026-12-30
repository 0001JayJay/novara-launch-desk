import { describe,it,expect } from 'vitest';
import { extractTasks, readinessReport, ownerChecklist, channelCopy } from '../server/tools/launch-tools.js';
describe('Launch Desk tools',()=>{
 it('extracts tasks with priorities and dependencies',()=>{const r=extractTasks('Build landing page. Approve copy. Test mobile.');expect(r.tasks[0].id).toBe('T1');expect(r.tasks[0].priority).toBe('high');});
 it('scores readiness and flags missing controls',()=>{const r=readinessReport({productBrief:'A detailed product brief that explains the service.',audience:'Local homeowners',launchDate:'2027-01-10',assets:'Logo and images available',constraints:'Budget fixed',websiteUrl:'https://example.com'});expect(r.score).toBeGreaterThan(0);expect(r.checks.some(c=>c.area==='Support and rollback'&&!c.ok)).toBe(true);});
 it('builds an owner checklist',()=>{const r=ownerChecklist('Friday','Launch X','No downtime');expect(r.some(x=>x.owner==='Engineering')).toBe(true);});
 it('drafts email and WhatsApp channels',()=>{const r=channelCopy({productName:'Site',businessName:'Client',audience:'Shoppers',productBrief:'Brief',websiteUrl:'https://example.com',channels:['Email','WhatsApp']});expect(r.email.body).toContain('NOVARA DIGITAL');expect(r.whatsapp).toContain('Preview');});
});
