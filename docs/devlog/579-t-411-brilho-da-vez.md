# 579 — Brilho da vez no combate

2026-12-29 · T-411 · REQ-339 · D-190 · SPEC-FRONTEND v2.232 · status: aguardando revisão

## O que mudou

- **Na sua vez:** o seu número na linha do tempo e o seu avatar têm o mesmo brilho, que pulsa devagar e no mesmo ritmo. O fundo amarelo e o contorno fixo saíram.
- **Na vez dos outros:** nada brilha. O número de quem age tem um contorno fino e parado, e a arena não marca ninguém.
- O brilho entra e sai com transição. Com movimento reduzido, fica parado.

## Decisões

Uma só propriedade de CSS (`--turn-glow`) anima a intensidade nos dois lugares. Vantagem: o ritmo é o mesmo e nada muda de tamanho nem de posição. Desvantagem: depende de `@property`, disponível nos navegadores atuais; sem suporte, o brilho aparece sem pulsar.

## Como verificar

1. Entre num combate e espere a sua vez: o número e o avatar pulsam juntos.
2. Encerre o turno: durante a vez dos outros, nada pulsa.

## Checks

Tipos, lint, guarda, formatação, build, testes da arena e e2e da arena.

## Commit

`style/t-411 soft glow on the player's combat turn`
