'use client';

import { motion } from 'framer-motion';
import {
  CheckCircle,
  AlertTriangle,
  Siren,
  Clock,
  Stethoscope,
  Pill,
  FlaskConical,
  Syringe,
  Activity,
  UserCheck,
  Building2,
  DollarSign,
  Shield,
  XCircle
} from 'lucide-react';
import type { ExtractedCharge } from '@/lib/types';

interface TimelineStage {
  id: string;
  name: string;
  icon: typeof CheckCircle;
  status: 'in-network' | 'out-of-network' | 'unknown' | 'overcharge';
  charges: ExtractedCharge[];
  totalAmount: number;
  issues: string[];
}

interface BillAutopsyTimelineProps {
  charges: ExtractedCharge[];
  providerName?: string;
}

// Map charge descriptions to stages
function categorizeCharge(charge: ExtractedCharge): string {
  const desc = (charge.description || '').toLowerCase();
  const code = (charge.procedure_code || '').toLowerCase();

  if (desc.includes('emergency') || desc.includes('er ') || desc.includes('room')) return 'admission';
  if (desc.includes('surgeon') || desc.includes('surgery') || desc.includes('procedure')) return 'surgery';
  if (desc.includes('anesthesi')) return 'anesthesia';
  if (desc.includes('lab') || desc.includes('blood') || desc.includes('test') || desc.includes('pathology')) return 'lab';
  if (desc.includes('xray') || desc.includes('x-ray') || desc.includes('ct') || desc.includes('mri') || desc.includes('imaging')) return 'imaging';
  if (desc.includes('pharmacy') || desc.includes('drug') || desc.includes('medication') || desc.includes('rx')) return 'pharmacy';
  if (desc.includes('recovery') || desc.includes('room') || desc.includes('bed')) return 'recovery';
  if (desc.includes('discharge') || desc.includes('follow')) return 'discharge';

  return 'other';
}

// Simulate network status based on charge flags
function getNetworkStatus(charge: ExtractedCharge): 'in-network' | 'out-of-network' | 'overcharge' | 'unknown' {
  if (charge.is_flagged) {
    if (charge.flag_severity === 'critical') return 'out-of-network';
    if (charge.flag_severity === 'warning') return 'overcharge';
  }
  return 'in-network';
}

const STAGE_CONFIG: Record<string, { name: string; icon: typeof CheckCircle }> = {
  admission: { name: 'Check-In / Admission', icon: UserCheck },
  surgery: { name: 'Surgery / Procedure', icon: Stethoscope },
  anesthesia: { name: 'Anesthesia', icon: Syringe },
  lab: { name: 'Lab Work', icon: FlaskConical },
  imaging: { name: 'Imaging / Scans', icon: Activity },
  pharmacy: { name: 'Pharmacy', icon: Pill },
  recovery: { name: 'Recovery Room', icon: Clock },
  discharge: { name: 'Discharge', icon: CheckCircle },
  other: { name: 'Other Services', icon: Building2 },
};

export function BillAutopsyTimeline({ charges, providerName }: BillAutopsyTimelineProps) {
  // Group charges by stage
  const stageMap = new Map<string, ExtractedCharge[]>();

  charges.forEach(charge => {
    const stage = categorizeCharge(charge);
    if (!stageMap.has(stage)) {
      stageMap.set(stage, []);
    }
    stageMap.get(stage)!.push(charge);
  });

  // Build timeline stages
  const stages: TimelineStage[] = [];
  const stageOrder = ['admission', 'surgery', 'anesthesia', 'lab', 'imaging', 'pharmacy', 'recovery', 'discharge', 'other'];

  stageOrder.forEach(stageId => {
    const stageCharges = stageMap.get(stageId);
    if (stageCharges && stageCharges.length > 0) {
      const config = STAGE_CONFIG[stageId];
      const hasOutOfNetwork = stageCharges.some(c => getNetworkStatus(c) === 'out-of-network');
      const hasOvercharge = stageCharges.some(c => getNetworkStatus(c) === 'overcharge');
      const totalAmount = stageCharges.reduce((sum, c) => sum + (c.total_price || 0), 0);

      const issues: string[] = [];
      stageCharges.forEach(c => {
        if (c.is_flagged && c.flag_reason) {
          issues.push(c.flag_reason);
        }
      });

      stages.push({
        id: stageId,
        name: config.name,
        icon: config.icon,
        status: hasOutOfNetwork ? 'out-of-network' : hasOvercharge ? 'overcharge' : 'in-network',
        charges: stageCharges,
        totalAmount,
        issues,
      });
    }
  });

  const leaksCount = stages.filter(s => s.status === 'out-of-network').length;
  const overchargesCount = stages.filter(s => s.status === 'overcharge').length;
  const totalLeakAmount = stages
    .filter(s => s.status === 'out-of-network' || s.status === 'overcharge')
    .reduce((sum, s) => sum + s.totalAmount, 0);

  if (stages.length === 0) {
    return null;
  }

  return (
    <div className="glass rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            Bill Autopsy Timeline
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Visual breakdown of your hospital visit
          </p>
        </div>
        {(leaksCount > 0 || overchargesCount > 0) && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 border border-red-500/30 rounded-full">
            <Siren className="w-4 h-4 text-red-400" />
            <span className="text-red-400 text-sm font-medium">
              {leaksCount + overchargesCount} Issue{leaksCount + overchargesCount > 1 ? 's' : ''} Found
            </span>
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="relative">
        {/* Timeline Line */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-slate-700 via-slate-600 to-slate-700" />

        {/* Stages */}
        <div className="space-y-4">
          {stages.map((stage, index) => {
            const IconComponent = stage.icon;
            const isLeak = stage.status === 'out-of-network';
            const isOvercharge = stage.status === 'overcharge';
            const isOk = stage.status === 'in-network';

            return (
              <motion.div
                key={stage.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`relative pl-16 ${index < stages.length - 1 ? 'pb-4' : ''}`}
              >
                {/* Node */}
                <div className={`absolute left-0 w-12 h-12 rounded-xl flex items-center justify-center ${
                  isLeak ? 'bg-red-500/20 border-2 border-red-500 animate-pulse' :
                  isOvercharge ? 'bg-yellow-500/20 border-2 border-yellow-500' :
                  'bg-green-500/20 border-2 border-green-500/50'
                }`}>
                  {isLeak ? (
                    <Siren className="w-6 h-6 text-red-400" />
                  ) : isOvercharge ? (
                    <AlertTriangle className="w-6 h-6 text-yellow-400" />
                  ) : (
                    <CheckCircle className="w-6 h-6 text-green-400" />
                  )}
                </div>

                {/* Content */}
                <div className={`p-4 rounded-xl border ${
                  isLeak ? 'bg-red-500/5 border-red-500/30' :
                  isOvercharge ? 'bg-yellow-500/5 border-yellow-500/30' :
                  'bg-slate-800/50 border-slate-700'
                }`}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <IconComponent className={`w-4 h-4 ${
                        isLeak ? 'text-red-400' :
                        isOvercharge ? 'text-yellow-400' :
                        'text-slate-400'
                      }`} />
                      <span className="font-medium text-white">{stage.name}</span>
                      {isLeak && (
                        <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs font-bold rounded-full">
                          OUT-OF-NETWORK
                        </span>
                      )}
                      {isOvercharge && (
                        <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs font-bold rounded-full">
                          OVERCHARGE
                        </span>
                      )}
                      {isOk && (
                        <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs font-bold rounded-full">
                          IN-NETWORK
                        </span>
                      )}
                    </div>
                    <span className={`font-bold ${
                      isLeak || isOvercharge ? 'text-red-400' : 'text-slate-300'
                    }`}>
                      ${stage.totalAmount.toLocaleString()}
                    </span>
                  </div>

                  {/* Charges List */}
                  <div className="space-y-1 text-sm">
                    {stage.charges.slice(0, 3).map((charge, i) => (
                      <div key={i} className="flex items-center justify-between text-slate-400">
                        <span className="truncate max-w-[200px]">
                          {charge.description || 'Unknown charge'}
                        </span>
                        <span className="font-mono text-xs">
                          ${(charge.total_price || 0).toLocaleString()}
                        </span>
                      </div>
                    ))}
                    {stage.charges.length > 3 && (
                      <p className="text-slate-500 text-xs">
                        +{stage.charges.length - 3} more items
                      </p>
                    )}
                  </div>

                  {/* Issues */}
                  {stage.issues.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-700/50">
                      {stage.issues.slice(0, 2).map((issue, i) => (
                        <p key={i} className={`text-xs ${isLeak ? 'text-red-300' : 'text-yellow-300'}`}>
                          {issue}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Summary */}
      {(leaksCount > 0 || overchargesCount > 0) && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: stages.length * 0.1 }}
          className="mt-6 p-4 rounded-xl bg-gradient-to-r from-red-500/10 to-orange-500/10 border border-red-500/30"
        >
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-red-400 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-white mb-1">
                We found {leaksCount + overchargesCount} &quot;leak{leaksCount + overchargesCount > 1 ? 's' : ''}&quot; in your timeline
              </p>
              <p className="text-sm text-slate-300">
                {leaksCount > 0 && (
                  <span className="text-red-400">{leaksCount} out-of-network charges</span>
                )}
                {leaksCount > 0 && overchargesCount > 0 && ' and '}
                {overchargesCount > 0 && (
                  <span className="text-yellow-400">{overchargesCount} overcharges</span>
                )}
                {' '}totaling{' '}
                <span className="text-white font-bold">${totalLeakAmount.toLocaleString()}</span>
              </p>
              {leaksCount > 0 && (
                <p className="text-xs text-cyan-400 mt-2">
                  Out-of-network charges may be disputable under the No Surprises Act
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
