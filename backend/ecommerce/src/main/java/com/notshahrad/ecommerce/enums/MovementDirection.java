package com.notshahrad.ecommerce.enums;

public enum MovementDirection {
    POSITIVE(1),
    NEGATIVE(-1);

    private final int multiplier;

    MovementDirection(int multiplier) {
        this.multiplier = multiplier;
    }

    public int getMultiplier() {
        return multiplier;
    }

    public boolean isAddition() {
        return multiplier > 0;
    }

    public boolean isSubtraction() {
        return multiplier < 0;
    }

    public int apply(int quantity) {
        return multiplier * quantity;
    }
}
