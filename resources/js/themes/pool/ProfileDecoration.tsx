"use client";

import { PROFILE_BUBBLE_COUNT } from "./bubbles";
import PoolBubbles from "./PoolBubbles";

export default function PoolProfileDecoration() {
  return (
    <PoolBubbles
      className="theme-pool-profile-bubbles"
      count={PROFILE_BUBBLE_COUNT}
    />
  );
}
