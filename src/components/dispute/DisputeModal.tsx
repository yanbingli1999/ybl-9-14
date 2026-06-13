import { AlertOctagon, Coins, Users, FileText, ShieldAlert, X, Scale, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import type { DisputeData, DisputeChoice, ClientRelation } from '../../../shared/types';

interface DisputeModalProps {
  dispute: DisputeData;
  onClose: () => void;
}

const DisputeModal = ({ dispute, onClose }: DisputeModalProps) => {
  const { handleDisputeChoice, player, clientRelations } = useGameStore();

  const getReasonText = (reason: string) => {
    switch (reason) {
      case 'late': return '延迟送达';
      case 'damage': return '货物损坏';
      case 'both': return '延迟且货损';
      default: return reason;
    }
  };

  const getReasonBadgeClass = (reason: string) => {
    switch (reason) {
      case 'late': return 'bg-amber-100 text-amber-700';
      case 'damage': return 'bg-red-100 text-red-700';
      case 'both': return 'bg-rose-100 text-rose-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const getRelationInfo = (clientName: string): ClientRelation => {
    const existing = clientRelations.find(cr => cr.clientName === clientName);
    if (existing) return existing;
    return { clientName, relationScore: 50, disputesLost: 0, disputesWon: 0 };
  };

  const getRelationGrade = (score: number) => {
    if (score >= 80) return { text: '极好', color: 'text-emerald-600', bg: 'bg-emerald-50' };
    if (score >= 60) return { text: '良好', color: 'text-teal-600', bg: 'bg-teal-50' };
    if (score >= 40) return { text: '一般', color: 'text-slate-600', bg: 'bg-slate-50' };
    if (score >= 20) return { text: '较差', color: 'text-amber-600', bg: 'bg-amber-50' };
    return { text: '恶劣', color: 'text-red-600', bg: 'bg-red-50' };
  };

  const handleChoice = (choice: DisputeChoice) => {
    handleDisputeChoice(choice);
    onClose();
  };

  const choices = [
    {
      key: 'pay' as DisputeChoice,
      icon: <Coins className="w-5 h-5" />,
      title: '赔钱息事',
      desc: '全额赔付索赔金额，换取客户谅解',
      hint: `赔付 ¥${dispute.totalClaim}，声望+5，客户关系改善`,
      color: 'amber',
      borderClass: 'border-amber-200 hover:border-amber-400 hover:bg-amber-50',
      iconBg: 'bg-amber-100 text-amber-600 group-hover:bg-amber-200',
    },
    {
      key: 'mediate' as DisputeChoice,
      icon: <Users className="w-5 h-5" />,
      title: '请中人调解',
      desc: '委托中间人协商，降低赔付金额',
      hint: `付调解费 ¥${Math.floor(dispute.totalClaim * 0.15)}，可减少 30%-70% 赔付`,
      color: 'indigo',
      borderClass: 'border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50',
      iconBg: 'bg-indigo-100 text-indigo-600 group-hover:bg-indigo-200',
    },
    {
      key: 'prove' as DisputeChoice,
      icon: <FileText className="w-5 h-5" />,
      title: '拿账本举证',
      desc: '出示账本证明己方无过错',
      hint: `成功率 ${Math.min(85, 40 + Math.floor(player.reputation / 1000 * 45))}%，成功可反获赔偿`,
      color: 'teal',
      borderClass: 'border-teal-200 hover:border-teal-400 hover:bg-teal-50',
      iconBg: 'bg-teal-100 text-teal-600 group-hover:bg-teal-200',
    },
    {
      key: 'refuse' as DisputeChoice,
      icon: <ShieldAlert className="w-5 h-5" />,
      title: '拒绝赔付',
      desc: '强硬拒绝，承担舆论风险',
      hint: '无需赔付，但可能导致声望大跌和客户关系恶化',
      color: 'red',
      borderClass: 'border-red-200 hover:border-red-400 hover:bg-red-50',
      iconBg: 'bg-red-100 text-red-600 group-hover:bg-red-200',
    },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden animate-in fade-in zoom-in duration-300 max-h-[92vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-rose-500 via-red-500 to-orange-500 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                <AlertOctagon className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-2xl font-bold">客户纠纷</h3>
                <p className="text-white/85 text-sm">委托人对运输结果不满，发起索赔</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-all"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-gradient-to-r from-rose-50 to-orange-50 rounded-xl p-5 border border-rose-100">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <Scale className="w-8 h-8 text-rose-500" />
                <div>
                  <div className="text-sm text-rose-600 font-medium">索赔总额</div>
                  <div className="text-3xl font-bold text-rose-700">¥{dispute.totalClaim}</div>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <div className="text-sm text-slate-500">涉及委托</div>
                  <div className="text-xl font-bold text-slate-700">{dispute.items.length} 单</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-slate-500">当前金币</div>
                  <div className="text-xl font-bold text-amber-600">¥{player.gold}</div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-lg font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              纠纷明细
            </h4>
            <div className="space-y-3">
              {dispute.items.map((item, index) => {
                const relation = getRelationInfo(item.clientName);
                const grade = getRelationGrade(relation.relationScore);
                return (
                  <div key={index} className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-200 flex items-center justify-center text-lg font-bold text-slate-600">
                          {index + 1}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800">{item.goodsName} x{item.quantity}</div>
                          <div className="text-sm text-slate-500 flex items-center gap-2">
                            <Users className="w-3.5 h-3.5" />
                            {item.clientName}
                            <span className={`px-2 py-0.5 rounded-full text-xs ${grade.bg} ${grade.color}`}>
                              关系{grade.text} ({relation.relationScore})
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-slate-500">索赔金额</div>
                        <div className="text-xl font-bold text-rose-600">¥{item.claimAmount}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getReasonBadgeClass(item.reason)}`}>
                        {getReasonText(item.reason)}
                      </span>
                      {item.isLate && (
                        <span className="px-3 py-1 rounded-full text-xs bg-amber-100 text-amber-700">
                          <AlertTriangle className="w-3 h-3 inline mr-1" />
                          迟到
                        </span>
                      )}
                      {item.damaged > 0 && (
                        <span className="px-3 py-1 rounded-full text-xs bg-red-100 text-red-700">
                          <XCircle className="w-3 h-3 inline mr-1" />
                          损坏 {item.damaged}/{item.quantity} 件
                        </span>
                      )}
                      {!item.isLate && item.damaged === 0 && (
                        <span className="px-3 py-1 rounded-full text-xs bg-emerald-100 text-emerald-700">
                          <CheckCircle className="w-3 h-3 inline mr-1" />
                          正常送达
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-lg font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-indigo-500" />
              处理方式
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {choices.map(choice => (
                <button
                  key={choice.key}
                  onClick={() => handleChoice(choice.key)}
                  className={`group p-4 border-2 rounded-xl transition-all text-left ${choice.borderClass}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-all ${choice.iconBg}`}>
                      {choice.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-800 group-hover:text-slate-900 flex items-center gap-2">
                        {choice.title}
                      </div>
                      <div className="text-sm text-slate-500 mt-0.5">
                        {choice.desc}
                      </div>
                      <div className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        {choice.hint}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-slate-500 leading-relaxed">
                <span className="font-medium text-slate-700">提示：</span>
                不同处理方式会影响金币、声望和客户关系。良好的客户关系会增加该客户的委托刷新概率并提供更优报酬，
                恶劣的关系则会减少其委托出现。声望会影响举证成功率。
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DisputeModal;
