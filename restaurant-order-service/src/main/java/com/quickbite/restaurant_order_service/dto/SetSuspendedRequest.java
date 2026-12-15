package com.quickbite.restaurant_order_service.dto;

import jakarta.validation.constraints.NotNull;

public record SetSuspendedRequest(@NotNull Boolean suspended) {}