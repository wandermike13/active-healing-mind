/**
 * PaywallScreen.tsx — Subscription options
 * 
 * Shows monthly and yearly plans, feature comparison, and purchase flow.
 * RevenueCat SDK calls are commented — uncomment after SDK install.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';

// import Purchases from 'react-native-purchases';
// import { REVENUECAT_API_KEY } from '@env';

const PLANS = [
  {
    id: 'ahm_pro_monthly',
    name: 'Monthly',
    price: '$4.99',
    period: '/month',
    description: 'Flexible, cancel anytime',
    badge: null,
  },
  {
    id: 'ahm_pro_yearly',
    name: 'Yearly',
    price: '$39.99',
    period: '/year',
    description: 'Save 33% — best value',
    badge: 'Best Value',
  },
];

const PRO_FEATURES = [
  '🔓 All 5 binaural beat tracks (including Sleep & Stress Relief)',
  '🚫 Ad-free experience',
  '📊 Full 90-day pain history & trend analysis',
  '📈 Advanced progress charts and weekly breakdowns',
  '🔔 Priority push notifications',
  '📤 Export your data (CSV)',
  '💚 Support independent development',
];

interface Props {
  onClose: () => void;
}

export default function PaywallScreen({ onClose }: Props) {
  const { setPremium } = useApp();
  const [selectedPlan, setSelectedPlan] = useState('ahm_pro_yearly');
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePurchase = async () => {
    setIsPurchasing(true);
    setError(null);

    try {
      // ─── Uncomment after RevenueCat SDK is installed ───
      // await Purchases.configure({ apiKey: REVENUECAT_API_KEY });
      // const offerings = await Purchases.getOfferings();
      // const pkg = offerings.current?.availablePackages.find(p => p.product.identifier === selectedPlan);
      // if (!pkg) throw new Error('Package not found');
      // const { customerInfo } = await Purchases.purchasePackage(pkg);
      // const isPro = customerInfo.entitlements.active['ahm_pro'] !== undefined;
      // await setPremium(isPro);

      // ─── Placeholder: simulate success for now ───
      await new Promise(resolve => setTimeout(resolve, 1500));
      await setPremium(true);
      Alert.alert('Welcome to Pro! ✨', 'You now have access to all tracks and features.');
      onClose();
    } catch (err: any) {
      if (err.userCancelled) {
        // User dismissed the purchase dialog
      } else {
        setError(err.message || 'Purchase failed. Please try again.');
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    setIsPurchasing(true);
    setError(null);

    try {
      // ─── Uncomment after RevenueCat SDK is installed ───
      // const { customerInfo } = await Purchases.restorePurchases();
      // const isPro = customerInfo.entitlements.active['ahm_pro'] !== undefined;
      // await setPremium(isPro);

      // Placeholder
      await new Promise(resolve => setTimeout(resolve, 1000));
      Alert.alert('No purchases found', 'There are no previous purchases to restore on this account.');
    } catch (err: any) {
      setError(err.message || 'Restore failed.');
    } finally {
      setIsPurchasing(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Close button */}
      <TouchableOpacity style={styles.closeButton} onPress={onClose}>
        <Text style={styles.closeIcon}>✕</Text>
      </TouchableOpacity>

      {/* Header */}
      <Text style={styles.emoji}>✨</Text>
      <Text style={styles.title}>Active Healing Mind Pro</Text>
      <Text style={styles.subtitle}>
        Unlock all tracks, advanced analytics, and an ad-free experience.
      </Text>

      {/* Plan selection */}
      <View style={styles.plansContainer}>
        {PLANS.map(plan => (
          <TouchableOpacity
            key={plan.id}
            style={[
              styles.planCard,
              selectedPlan === plan.id && styles.planCardActive,
            ]}
            onPress={() => setSelectedPlan(plan.id)}
          >
            {plan.badge && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{plan.badge}</Text>
              </View>
            )}
            <View style={styles.planInfo}>
              <Text style={styles.planName}>{plan.name}</Text>
              <Text style={styles.planDescription}>{plan.description}</Text>
            </View>
            <View style={styles.planPrice}>
              <Text style={styles.priceAmount}>{plan.price}</Text>
              <Text style={styles.pricePeriod}>{plan.period}</Text>
            </View>
            <View style={[styles.radio, selectedPlan === plan.id && styles.radioActive]}>
              {selectedPlan === plan.id && <View style={styles.radioDot} />}
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Features list */}
      <View style={styles.featuresContainer}>
        <Text style={styles.featuresTitle}>What you get with Pro:</Text>
        {PRO_FEATURES.map((f, i) => (
          <Text key={i} style={styles.featureItem}>{f}</Text>
        ))}
      </View>

      {/* Purchase button */}
      <TouchableOpacity
        style={styles.purchaseButton}
        onPress={handlePurchase}
        disabled={isPurchasing}
      >
        {isPurchasing ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.purchaseButtonText}>Subscribe</Text>
        )}
      </TouchableOpacity>

      {/* Restore */}
      <TouchableOpacity style={styles.restoreButton} onPress={handleRestore} disabled={isPurchasing}>
        <Text style={styles.restoreText}>Restore Purchases</Text>
      </TouchableOpacity>

      {/* Error */}
      {error && <Text style={styles.errorText}>{error}</Text>}

      {/* Legal */}
      <Text style={styles.legalText}>
        Payment will be charged to your Apple ID or Google Play account. Subscriptions
        auto-renew unless cancelled at least 24 hours before the end of the current period.
        Manage or cancel anytime in your account settings.
      </Text>

      <View style={{ height: spacing.xxl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing.lg,
  },
  closeButton: {
    alignSelf: 'flex-end',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  closeIcon: {
    fontSize: 16,
    color: colors.textMuted,
    fontWeight: '700',
  },
  emoji: {
    fontSize: 56,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: '800',
    color: colors.navy,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: fontSize.md,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  plansContainer: {
    marginBottom: spacing.xl,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 2,
    borderColor: colors.border,
  },
  planCardActive: {
    borderColor: colors.teal,
    backgroundColor: '#F0FBFC',
  },
  badge: {
    position: 'absolute',
    top: -10,
    right: spacing.lg,
    backgroundColor: colors.warning,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  planInfo: {
    flex: 1,
  },
  planName: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  planDescription: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  planPrice: {
    alignItems: 'flex-end',
    marginRight: spacing.md,
  },
  priceAmount: {
    fontSize: fontSize.xl,
    fontWeight: '800',
    color: colors.navy,
  },
  pricePeriod: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.teal,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.teal,
  },
  featuresContainer: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  featuresTitle: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.navy,
    marginBottom: spacing.md,
  },
  featureItem: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  purchaseButton: {
    backgroundColor: colors.teal,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  purchaseButtonText: {
    color: '#FFFFFF',
    fontSize: fontSize.lg,
    fontWeight: '700',
  },
  restoreButton: {
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  restoreText: {
    color: colors.teal,
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  errorText: {
    color: colors.danger,
    fontSize: fontSize.sm,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  legalText: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    lineHeight: 18,
    textAlign: 'center',
  },
});
