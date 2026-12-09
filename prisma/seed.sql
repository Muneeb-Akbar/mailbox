INSERT INTO "User" (id, email, "passwordHash", name, role, "createdAt", "updatedAt")
VALUES (gen_random_uuid(), 'admin@example.com', '$2b$12$NzMHZJYJb.IxsN0i1SqXVecJldfy4a1MhzcHsbPW/5/XJrXn/H3BC', 'Admin User', 'ADMIN', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

INSERT INTO "User" (id, email, "passwordHash", name, role, "createdAt", "updatedAt")
VALUES (gen_random_uuid(), 'customer@example.com', '$2b$12$si3QrUvliY.YHDPKtOGHzOeVG/4OVQFPk2cMBEmPfBwdd5vIZLKG.', 'Customer User', 'CUSTOMER', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;
