import type { 
  Commission, 
  Goods, 
  City, 
  Weather, 
  GameEvent,
  Player,
  PlayerVehicle,
  Warehouse,
  SaveGame,
  Trip,
  DisputeData,
  DisputeItem,
  DisputeChoice,
  DisputeChoiceEffect,
  DisputeReason,
  ClientRelation,
  CLIENT_NAMES as CLIENT_NAMES_IMPORT
} from '../../shared/types';
import { CLIENT_NAMES } from '../../shared/types';
import { calculateReputationGrade, calculateWarehouseCapacity, calculateWarehouseUpgradeCost, type TripSettlement } from './settlement';

export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export const getCurrentDate = (day: number): string => {
  const baseDate = new Date('2024-01-01');
  baseDate.setDate(baseDate.getDate() + day - 1);
  return `${baseDate.getFullYear()}年${baseDate.getMonth() + 1}月${baseDate.getDate()}日`;
};

export const generateRandomCommissions = (
  goodsList: Goods[],
  cities: City[],
  reputationGrade: string,
  count: number = 6,
  clientRelations: ClientRelation[] = []
): Commission[] => {
  const commissions: Commission[] = [];
  const destinations = cities.filter(c => c.id !== 'yuegang');
  
  let qualityMultiplier = 1;
  if (reputationGrade === '甲') qualityMultiplier = 1.5;
  else if (reputationGrade === '乙') qualityMultiplier = 1.2;
  else if (reputationGrade === '丁') qualityMultiplier = 0.8;
  
  const clientPool: { name: string; weight: number }[] = CLIENT_NAMES.map(name => {
    const modifier = getCommissionRefreshModifier(clientRelations, name);
    return { name, weight: modifier };
  });
  const totalWeight = clientPool.reduce((sum, c) => sum + c.weight, 0);

  const pickClientName = (): string => {
    let random = Math.random() * totalWeight;
    for (const client of clientPool) {
      random -= client.weight;
      if (random <= 0) return client.name;
    }
    return clientPool[0].name;
  };
  
  for (let i = 0; i < count; i++) {
    const goods = goodsList[Math.floor(Math.random() * goodsList.length)];
    const destination = destinations[Math.floor(Math.random() * destinations.length)];
    const clientName = pickClientName();
    
    const baseQuantity = Math.floor(Math.random() * 15) + 5;
    const quantity = Math.ceil(baseQuantity * qualityMultiplier);
    
    const baseReward = goods.basePrice * quantity;
    const rewardMultiplier = 1.2 + Math.random() * 0.6;
    const reward = Math.floor(baseReward * rewardMultiplier * qualityMultiplier);
    
    const deadlineBase = 12 + Math.floor(Math.random() * 36);
    const deadlineHours = Math.ceil(deadlineBase / qualityMultiplier);
    
    const isEmergency = Math.random() < 0.2;
    const finalReward = isEmergency ? Math.floor(reward * 1.5) : reward;
    const finalDeadline = isEmergency ? Math.ceil(deadlineHours * 0.7) : deadlineHours;

    const relation = getClientRelation(clientRelations, clientName);
    let relationRewardBonus = 1;
    if (relation.relationScore >= 80) relationRewardBonus = 1.1;
    else if (relation.relationScore <= 20) relationRewardBonus = 0.9;
    
    commissions.push({
      id: generateId(),
      goodsId: goods.id,
      goodsName: goods.name,
      destinationId: destination.id,
      destinationName: destination.name,
      quantity,
      reward: Math.floor(finalReward * relationRewardBonus),
      deadlineHours: finalDeadline,
      fragility: goods.fragility,
      isAccepted: false,
      clientName,
      disputeStatus: 'none',
      createdAt: Date.now(),
    });
  }
  
  return commissions;
};

export const getRandomWeather = (weatherList: Weather[]): Weather => {
  const weights = [40, 25, 12, 5, 8, 4, 3, 3];
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let random = Math.random() * totalWeight;
  
  for (let i = 0; i < weatherList.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      return weatherList[i];
    }
  }
  
  return weatherList[0];
};

export const getRandomEvents = (
  eventsList: GameEvent[],
  routeType: 'land' | 'water',
  count: number = 2
): GameEvent[] => {
  const filteredEvents = eventsList.filter(e => {
    if (routeType === 'water' && e.id === 'bandit') return false;
    if (routeType === 'land' && e.id === 'pirate') return false;
    return true;
  });
  
  const selected: GameEvent[] = [];
  const shuffled = [...filteredEvents].sort(() => Math.random() - 0.5);
  
  for (const event of shuffled) {
    if (selected.length >= count) break;
    if (Math.random() < event.probability * 2) {
      selected.push(event);
    }
  }
  
  return selected;
};

export const createInitialPlayer = (): Player => {
  return {
    id: generateId(),
    name: '月港邮差',
    gold: 1000,
    reputation: 600,
    reputationGrade: '丙',
    priceBonus: 0,
    currentDay: 1,
    timeOfDay: 'morning',
  };
};

export const createInitialVehicles = (): PlayerVehicle[] => {
  return [
    {
      id: generateId(),
      vehicleId: 'donkey-cart',
      name: '驴车',
      type: 'land',
      capacity: 50,
      speed: 12,
      costPerHour: 5,
      icon: '🐴',
      isAvailable: true,
    },
    {
      id: generateId(),
      vehicleId: 'small-boat',
      name: '小渡船',
      type: 'water',
      capacity: 80,
      speed: 20,
      costPerHour: 15,
      icon: '⛵',
      isAvailable: true,
    },
  ];
};

export const createInitialWarehouse = (): Warehouse => {
  const level = 1;
  return {
    id: generateId(),
    level,
    capacity: calculateWarehouseCapacity(level),
    usedSpace: 0,
    upgradeCost: calculateWarehouseUpgradeCost(level),
  };
};

export const createInitialSaveGame = (): SaveGame => {
  const player = createInitialPlayer();
  const repInfo = calculateReputationGrade(player.reputation);
  player.reputationGrade = repInfo.grade;
  player.priceBonus = repInfo.priceBonus;
  
  return {
    player,
    commissions: [],
    trips: [],
    vehicles: createInitialVehicles(),
    warehouse: createInitialWarehouse(),
    ledger: [],
    currentWeatherId: 'sunny',
    clientRelations: [],
    disputeResolutions: [],
    savedAt: Date.now(),
  };
};

export const advanceTime = (player: Player): Player => {
  const timeOrder: Player['timeOfDay'][] = ['morning', 'afternoon', 'evening', 'night'];
  const currentIndex = timeOrder.indexOf(player.timeOfDay);
  
  let newTimeOfDay: Player['timeOfDay'];
  let newDay = player.currentDay;
  
  if (currentIndex === timeOrder.length - 1) {
    newTimeOfDay = 'morning';
    newDay += 1;
  } else {
    newTimeOfDay = timeOrder[currentIndex + 1];
  }
  
  return {
    ...player,
    timeOfDay: newTimeOfDay,
    currentDay: newDay,
  };
};

export const getTimeOfDayName = (timeOfDay: Player['timeOfDay']): string => {
  const names: Record<Player['timeOfDay'], string> = {
    morning: '清晨',
    afternoon: '午后',
    evening: '傍晚',
    night: '夜晚',
  };
  return names[timeOfDay];
};

export const canAcceptCommission = (
  commission: Commission,
  warehouse: Warehouse,
  goodsList: Goods[],
  acceptedCommissions: Commission[]
): { canAccept: boolean; reason?: string } => {
  const goods = goodsList.find(g => g.id === commission.goodsId);
  if (!goods) {
    return { canAccept: false, reason: '货物信息不存在' };
  }
  
  const newLoad = commission.quantity * goods.weight;
  const currentLoad = acceptedCommissions.reduce((total, c) => {
    const g = goodsList.find(good => good.id === c.goodsId);
    return total + (c.quantity * (g?.weight || 1));
  }, 0);
  
  if (currentLoad + newLoad > warehouse.capacity) {
    return { canAccept: false, reason: '仓库容量不足' };
  }
  
  return { canAccept: true };
};

export const calculateWarehouseUsedSpace = (
  commissions: Commission[],
  goodsList: Goods[],
  completedTrips: Trip[]
): number => {
  const activeCommissions = commissions.filter(c => c.isAccepted && !c.isCompleted);
  
  return activeCommissions.reduce((total, commission) => {
    const goods = goodsList.find(g => g.id === commission.goodsId);
    return total + (commission.quantity * (goods?.weight || 1));
  }, 0);
};

export const getTimeOfDayHours = (timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night'): number => {
  const hoursMap: Record<'morning' | 'afternoon' | 'evening' | 'night', number> = {
    morning: 6,
    afternoon: 12,
    evening: 18,
    night: 24,
  };
  return hoursMap[timeOfDay];
};

export const calculateTotalGameHours = (day: number, timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night'): number => {
  return (day - 1) * 24 + getTimeOfDayHours(timeOfDay);
};

export const calculateIsLateGameTime = (
  acceptedGameHours: number,
  deadlineHours: number,
  departedGameHours: number,
  totalTripHours: number,
  extraDelay: number
): boolean => {
  const deadlineGameTime = acceptedGameHours + deadlineHours;
  const arrivalGameTime = departedGameHours + totalTripHours + extraDelay;
  return arrivalGameTime > deadlineGameTime;
};

export const getRandomClientName = (): string => {
  return CLIENT_NAMES[Math.floor(Math.random() * CLIENT_NAMES.length)];
};

export const getClientRelation = (
  clientRelations: ClientRelation[],
  clientName: string
): ClientRelation => {
  const existing = clientRelations.find(cr => cr.clientName === clientName);
  if (existing) return existing;
  return {
    clientName,
    relationScore: 50,
    disputesLost: 0,
    disputesWon: 0,
  };
};

export const shouldTriggerDispute = (
  commission: { damaged: number; quantity: number; isLate: boolean; baseReward: number },
  clientRelation: ClientRelation
): boolean => {
  const damageRatio = commission.quantity > 0 ? commission.damaged / commission.quantity : 0;
  const highDamage = damageRatio >= 0.3;
  const isLate = commission.isLate;

  if (!highDamage && !isLate) return false;

  let baseProbability = 0;
  if (highDamage && isLate) {
    baseProbability = 0.85;
  } else if (highDamage) {
    baseProbability = 0.6;
  } else if (isLate) {
    baseProbability = 0.4;
  }

  const relationFactor = 1 - (clientRelation.relationScore - 50) / 200;
  const finalProbability = Math.min(0.95, Math.max(0.1, baseProbability * relationFactor));

  return Math.random() < finalProbability;
};

export const calculateDisputeReason = (
  damaged: number,
  quantity: number,
  isLate: boolean
): DisputeReason => {
  const damageRatio = quantity > 0 ? damaged / quantity : 0;
  const highDamage = damageRatio >= 0.3;

  if (highDamage && isLate) return 'both';
  if (highDamage) return 'damage';
  return 'late';
};

export const calculateClaimAmount = (
  baseReward: number,
  damaged: number,
  quantity: number,
  reason: DisputeReason
): number => {
  const damageRatio = quantity > 0 ? damaged / quantity : 0;
  let claimRatio = 0;

  switch (reason) {
    case 'both':
      claimRatio = 0.5 + damageRatio * 0.8;
      break;
    case 'damage':
      claimRatio = 0.3 + damageRatio * 0.6;
      break;
    case 'late':
      claimRatio = 0.25 + Math.random() * 0.2;
      break;
  }

  return Math.floor(baseReward * claimRatio);
};

export const generateDispute = (
  tripId: string,
  settlement: TripSettlement,
  commissions: Commission[],
  clientRelations: ClientRelation[]
): DisputeData | null => {
  const disputeItems: DisputeItem[] = [];

  settlement.commissions.forEach(sc => {
    const originalCommission = commissions.find(c => c.id === sc.commissionId);
    if (!originalCommission) return;

    const clientName = originalCommission.clientName || getRandomClientName();
    const relation = getClientRelation(clientRelations, clientName);

    if (shouldTriggerDispute(
      { damaged: sc.damaged, quantity: sc.quantity, isLate: sc.isLate, baseReward: sc.baseReward },
      relation
    )) {
      const reason = calculateDisputeReason(sc.damaged, sc.quantity, sc.isLate);
      const claimAmount = calculateClaimAmount(sc.baseReward, sc.damaged, sc.quantity, reason);

      disputeItems.push({
        commissionId: sc.commissionId,
        goodsName: sc.goodsName,
        quantity: sc.quantity,
        damaged: sc.damaged,
        isLate: sc.isLate,
        claimAmount,
        reason,
        clientName,
      });
    }
  });

  if (disputeItems.length === 0) return null;

  return {
    id: generateId(),
    tripId,
    items: disputeItems,
    totalClaim: disputeItems.reduce((sum, item) => sum + item.claimAmount, 0),
    createdAt: Date.now(),
  };
};

export const calculateDisputeChoiceEffect = (
  choice: DisputeChoice,
  dispute: DisputeData,
  playerReputation: number,
  clientRelation: ClientRelation
): DisputeChoiceEffect => {
  const totalClaim = dispute.totalClaim;
  let goldChange = 0;
  let reputationChange = 0;
  let clientRelationChange = 0;
  let description = '';
  let success = false;

  switch (choice) {
    case 'pay': {
      goldChange = -totalClaim;
      reputationChange = 5;
      clientRelationChange = 10;
      description = `全额赔付 ¥${totalClaim}，委托人表示满意，客户关系改善。`;
      success = true;
      break;
    }
    case 'mediate': {
      const mediateFee = Math.floor(totalClaim * 0.15);
      const reductionRate = 0.3 + Math.random() * 0.4;
      const actualPay = Math.floor(totalClaim * (1 - reductionRate));
      goldChange = -(mediateFee + actualPay);
      reputationChange = 0;
      clientRelationChange = 0;
      description = `支付中人调解费 ¥${mediateFee}，经调解赔付 ¥${actualPay}，纠纷平息。`;
      success = actualPay < totalClaim;
      break;
    }
    case 'prove': {
      const successRate = Math.min(0.85, 0.4 + (playerReputation / 1000) * 0.45);
      if (Math.random() < successRate) {
        const partialReturn = Math.floor(totalClaim * 0.2);
        goldChange = partialReturn;
        reputationChange = 15;
        clientRelationChange = -5;
        description = `账本记录详实，举证成功！无需赔付，还赢得了部分名誉赔偿 ¥${partialReturn}。`;
        success = true;
      } else {
        const extraPenalty = Math.floor(totalClaim * 0.3);
        goldChange = -(totalClaim + extraPenalty);
        reputationChange = -15;
        clientRelationChange = -15;
        description = `举证不力，账本存在疑点。不仅需全额赔付 ¥${totalClaim}，还被追加罚款 ¥${extraPenalty}。`;
        success = false;
      }
      break;
    }
    case 'refuse': {
      const badPublicityChance = 0.5 + (100 - clientRelation.relationScore) / 200;
      if (Math.random() < badPublicityChance) {
        const socialCost = Math.floor(playerReputation * 0.05) + 20;
        goldChange = 0;
        reputationChange = -socialCost;
        clientRelationChange = -30;
        description = `强硬拒绝赔付！委托人四处宣扬，声望大跌 ${socialCost} 点，客户关系严重恶化。`;
        success = false;
      } else {
        goldChange = 0;
        reputationChange = -5;
        clientRelationChange = -20;
        description = `拒绝赔付。委托人未再追究，但客户关系恶化，声望略有下降。`;
        success = true;
      }
      break;
    }
  }

  return {
    choice,
    goldChange,
    reputationChange,
    clientRelationChange,
    description,
    success,
  };
};

export const updateClientRelations = (
  clientRelations: ClientRelation[],
  clientName: string,
  change: number,
  wonDispute: boolean
): ClientRelation[] => {
  const existingIndex = clientRelations.findIndex(cr => cr.clientName === clientName);
  let updated: ClientRelation;

  if (existingIndex >= 0) {
    const existing = clientRelations[existingIndex];
    updated = {
      ...existing,
      relationScore: Math.max(0, Math.min(100, existing.relationScore + change)),
      disputesWon: existing.disputesWon + (wonDispute ? 1 : 0),
      disputesLost: existing.disputesLost + (!wonDispute ? 1 : 0),
    };
    const result = [...clientRelations];
    result[existingIndex] = updated;
    return result;
  } else {
    updated = {
      clientName,
      relationScore: Math.max(0, Math.min(100, 50 + change)),
      disputesWon: wonDispute ? 1 : 0,
      disputesLost: !wonDispute ? 1 : 0,
    };
    return [...clientRelations, updated];
  }
};

export const getCommissionRefreshModifier = (
  clientRelations: ClientRelation[],
  clientName: string
): number => {
  const relation = getClientRelation(clientRelations, clientName);
  if (relation.relationScore >= 80) return 1.5;
  if (relation.relationScore >= 60) return 1.2;
  if (relation.relationScore <= 20) return 0.4;
  if (relation.relationScore <= 40) return 0.7;
  return 1.0;
};
