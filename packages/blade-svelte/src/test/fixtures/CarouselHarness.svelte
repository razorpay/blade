<script lang="ts">
  import Carousel from '../../components/carousel/Carousel.svelte';
  import type { CarouselStyleProps } from '../../components/carousel/styles';

  interface Props extends CarouselStyleProps {
    autoPlay?: boolean;
    autoPlayInterval?: number;
    showIndicators?: boolean;
    showNavigationButtons?: boolean;
    withLabels?: boolean;
    onChange?: (index: number) => void;
    /** The slides. @default three offers */
    offers?: string[];
  }

  let {
    autoPlay,
    autoPlayInterval,
    showIndicators,
    withLabels = true,
    onChange,
    offers = ['10% off', 'No-cost EMI', 'Cashback'],
    ...style
  }: Props = $props();
</script>

<Carousel
  items={offers}
  itemKey={(offer) => offer}
  {autoPlay}
  {autoPlayInterval}
  {showIndicators}
  {onChange}
  {...style}
  accessibilityLabel="Offers"
  slideLabel={withLabels ? (n, count) => `Offer ${n} of ${count}` : undefined}
  indicatorLabel={withLabels ? (n) => `Go to offer ${n}` : undefined}
  data-analytics-section="offers"
  testID="offers"
>
  {#snippet children(offer)}
    <p>{offer}</p>
  {/snippet}
</Carousel>
