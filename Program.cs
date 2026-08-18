using System.Numerics;
using Raylib_cs;
using MiniSurvivors;

// Khởi tạo cửa sổ
Raylib.InitWindow(1000, 700, "Mini-Survivors - Bước 6: Waves & Boss & Victory");
Raylib.SetTargetFPS(60);

// Game variables
Map map = new Map(1000, 700);
Player player = new Player(500, 350);
List<Enemy> enemies = new List<Enemy>();
List<Projectile> projectiles = new List<Projectile>();
List<ExperienceGem> gems = new List<ExperienceGem>();

// Enemy spawning
float spawnTimer = 0f;
float SPAWN_INTERVAL = 1.5f;

// Auto-attack
float attackTimer = 0f;

// Game state
GameState gameState = GameState.Playing;
PowerUpManager powerUpManager = new PowerUpManager();
List<PowerUp> levelUpOptions = new List<PowerUp>();
int selectedUpgradeIndex = -1;

// Game timer (3 minutes = 180 seconds)
float gameTimer = 180f;
const float GAME_DURATION = 180f;

// Wave difficulty
float waveDifficulty = 1f;
bool bossSpawned = false;

// For tracking damage per frame to prevent continuous damage
Dictionary<Enemy, float> lastDamageTime = new Dictionary<Enemy, float>();

// Random instance
Random random = new Random();

// Game loop
while (!Raylib.WindowShouldClose())
{
    float deltaTime = Raylib.GetFrameTime();

    if ((gameState == GameState.Playing || gameState == GameState.Paused) && Raylib.IsKeyPressed(KeyboardKey.P))
    {
        gameState = gameState == GameState.Playing ? GameState.Paused : GameState.Playing;
    }

    if ((gameState == GameState.Playing || gameState == GameState.Paused) &&
        Raylib.IsMouseButtonPressed(MouseButton.Left))
    {
        Rectangle pauseButton = new Rectangle(865, 75, 110, 34);
        Vector2 mouse = new Vector2(Raylib.GetMouseX(), Raylib.GetMouseY());

        if (Raylib.CheckCollisionPointRec(mouse, pauseButton))
        {
            gameState = gameState == GameState.Playing ? GameState.Paused : GameState.Playing;
        }
    }

    // ========== HANDLE RESTART ==========
    if ((gameState == GameState.GameOver || gameState == GameState.Victory) && Raylib.IsKeyPressed(KeyboardKey.R))
    {
        // Reset game
        player = new Player(500, 350);
        enemies.Clear();
        projectiles.Clear();
        gems.Clear();
        gameState = GameState.Playing;
        gameTimer = GAME_DURATION;
        waveDifficulty = 1f;
        bossSpawned = false;
        spawnTimer = 0f;
        attackTimer = 0f;
        lastDamageTime.Clear();
    }

    // ========== UPDATE ==========
    if (gameState == GameState.Playing)
    {
        player.Update(deltaTime, map);

        // Game timer countdown
        gameTimer -= deltaTime;
        if (gameTimer <= 0)
        {
            gameTimer = 0;
            gameState = GameState.Victory;
        }

        // Wave difficulty increases over time
        waveDifficulty = 1f + (GAME_DURATION - gameTimer) / GAME_DURATION;
        SPAWN_INTERVAL = Math.Max(0.3f, 1.5f / waveDifficulty);

        // Boss spawn in last 30 seconds
        if (gameTimer <= 30 && !bossSpawned)
        {
            bossSpawned = true;
            SpawnBoss();
        }

        // Check player death
        if (player.CurrentHp <= 0)
        {
            gameState = GameState.GameOver;
        }
    }

    // Spawn enemies
    if (gameState == GameState.Playing)
    {
        spawnTimer += deltaTime;
        if (spawnTimer >= SPAWN_INTERVAL)
        {
            spawnTimer = 0f;
            SpawnEnemy();
        }

        // Auto-attack: Bắn đạn về phía quái gần nhất
        attackTimer += deltaTime;
        if (attackTimer >= player.AttackCooldown && enemies.Count > 0)
        {
            attackTimer = 0f;
            FireAtNearestEnemy();
        }
    }

    // Update enemies
    if (gameState == GameState.Playing)
    {
        foreach (var enemy in enemies)
        {
            enemy.MoveTowardsPlayer(player, deltaTime, map);
        }

        // Update projectiles
        foreach (var proj in projectiles)
        {
            proj.Update(deltaTime);

            // Đạn không được xuyên qua vật cản
            if (map.IsBlocked(proj.Position, proj.Radius))
            {
                proj.Position = new Vector2(-100, -100);
            }
        }

        // Update gems
        foreach (var gem in gems)
        {
            gem.Update(player, deltaTime);
        }
    }

    // Check collision: Projectile -> Enemy
    if (gameState == GameState.Playing)
    {
        foreach (var proj in projectiles)
        {
            foreach (var enemy in enemies)
            {
                float distance = Vector2.Distance(proj.Position, enemy.Position);
                if (distance < proj.Radius + enemy.Radius)
                {
                    // Va chạm! Quái mất máu
                    enemy.TakeDamage(proj.Damage);
                    proj.Position = new Vector2(-100, -100); // Đánh dấu đạn để xóa
                }
            }
        }

        // Check collision: Enemy -> Player
        foreach (var enemy in enemies)
        {
            float distance = Vector2.Distance(player.Position, enemy.Position);
            if (distance < player.Radius + enemy.Radius)
            {
                // Kiểm tra để tránh damage liên tục
                float currentTime = gameTimer;
                if (!lastDamageTime.ContainsKey(enemy) || (currentTime - lastDamageTime[enemy]) > 0.5f)
                {
                    // Va chạm! Player mất 5 HP (mỗi 0.5 giây tối đa)
                    float damageToPlayer = 5 * (1 - player.DamageReduction);
                    player.CurrentHp -= damageToPlayer;
                    lastDamageTime[enemy] = currentTime;
                }
                enemy.Position = new Vector2(-100, -100); // Đẩy quái ra khỏi màn hình
            }
        }

        // Check collision: Player -> ExperienceGem
        foreach (var gem in gems)
        {
            float distance = Vector2.Distance(player.Position, gem.Position);
            if (distance < player.Radius + gem.Radius)
            {
                // Player hấp thụ ngọc EXP
                player.GainEXP(gem.Experience);
                gem.Position = new Vector2(-100, -100); // Đánh dấu để xóa

                // Kiểm tra level up
                if (gameState == GameState.Playing && player.CheckLevelUp())
                {
                    gameState = GameState.LevelUpMenu;
                    levelUpOptions = powerUpManager.GetRandomPowerUps(3);
                    selectedUpgradeIndex = -1;
                }
            }
        }
    }

    // Remove dead enemies and drop EXP gems
    if (gameState == GameState.Playing)
    {
        for (int i = enemies.Count - 1; i >= 0; i--)
        {
            if (!enemies[i].IsAlive)
            {
                // Sinh ngọc EXP tại vị trí quái chết
                gems.Add(new ExperienceGem(enemies[i].Position, experience: 10f));
                enemies.RemoveAt(i);
            }
        }

        // Remove off-screen projectiles
        projectiles.RemoveAll(p => p.IsOffScreen());

        // Remove off-screen gems
        gems.RemoveAll(g => g.IsOffScreen());
    }

    // ========== HANDLE LEVEL UP MENU INPUT ==========
    if (gameState == GameState.LevelUpMenu)
    {
        if (Raylib.IsKeyPressed(KeyboardKey.One))
        {
            selectedUpgradeIndex = 0;
        }
        else if (Raylib.IsKeyPressed(KeyboardKey.Two))
        {
            selectedUpgradeIndex = 1;
        }
        else if (Raylib.IsKeyPressed(KeyboardKey.Three))
        {
            selectedUpgradeIndex = 2;
        }

        // Nếu chọn một option, áp dụng và quay về Playing
        if (selectedUpgradeIndex >= 0 && selectedUpgradeIndex < levelUpOptions.Count)
        {
            levelUpOptions[selectedUpgradeIndex].ApplyEffect(player);
            gameState = GameState.Playing;
            selectedUpgradeIndex = -1;
            levelUpOptions.Clear();
        }
    }

    // ========== DRAW ==========
    Raylib.BeginDrawing();
    Raylib.ClearBackground(Color.Black);

    // Draw map and environment
    map.Draw();

    // Draw player
    player.Draw();

    // Draw enemies
    foreach (var enemy in enemies)
    {
        enemy.Draw();
    }

    // Draw projectiles
    foreach (var proj in projectiles)
    {
        proj.Draw();
    }

    // Draw gems
    foreach (var gem in gems)
    {
        gem.Draw();
    }

    // Draw HP Bar for Player
    DrawHealthBar(player);

    // Draw EXP Bar for Player
    DrawExperienceBar(player);

    // Draw debug info
    Raylib.DrawText($"Level: {player.Level}", 10, 140, 20, Color.White);
    Raylib.DrawText($"Enemies: {enemies.Count}", 210, 50, 20, Color.White);
    Raylib.DrawText($"Projectiles: {projectiles.Count}", 210, 80, 20, Color.White);
    Raylib.DrawText($"Gems: {gems.Count}", 210, 110, 20, Color.White);

    // Draw Timer and pause button
    DrawTimer();
    DrawPauseButton();

    // Draw pause overlay if active
    if (gameState == GameState.Paused)
    {
        DrawPauseScreen();
    }

    // Draw Level Up Menu if active
    if (gameState == GameState.LevelUpMenu)
    {
        DrawLevelUpMenu();
    }

    // Draw Game Over screen
    if (gameState == GameState.GameOver)
    {
        DrawGameOverScreen();
    }

    // Draw Victory screen
    if (gameState == GameState.Victory)
    {
        DrawVictoryScreen();
    }

    Raylib.EndDrawing();
}

Raylib.CloseWindow();

// ========== FUNCTIONS ==========
void SpawnEnemy()
{
    float x, y;
    int attempts = 0;

    do
    {
        attempts++;
        int side = random.Next(4);
        switch (side)
        {
            case 0: // Top
                x = random.Next(0, 1000);
                y = -20;
                break;
            case 1: // Bottom
                x = random.Next(0, 1000);
                y = 720;
                break;
            case 2: // Left
                x = -20;
                y = random.Next(0, 700);
                break;
            default: // Right
                x = 1020;
                y = random.Next(0, 700);
                break;
        }

        if (attempts > 20)
        {
            x = 500;
            y = -40;
        }
    }
    while (map.IsBlocked(new Vector2(x, y), 20f) && attempts < 50);

    enemies.Add(new Enemy(x, y));
}

void DrawHealthBar(Player player)
{
    float barWidth = 200f;
    float barHeight = 20f;
    float x = 10f;
    float y = 10f;

    // Background bar (red - missing HP)
    Raylib.DrawRectangle((int)x, (int)y, (int)barWidth, (int)barHeight, new Color(180, 0, 0, 255));

    // Health bar (green - current HP)
    float healthPercent = player.CurrentHp / player.MaxHp;
    Raylib.DrawRectangle((int)x, (int)y, (int)(barWidth * healthPercent), (int)barHeight, Color.Green);

    // Border
    Raylib.DrawRectangleLines((int)x, (int)y, (int)barWidth, (int)barHeight, Color.White);

    // Text
    Raylib.DrawText($"{player.CurrentHp:F0}/{player.MaxHp:F0}", (int)(x + 5), (int)(y + 2), 16, Color.White);
}

void DrawExperienceBar(Player player)
{
    float barWidth = 200f;
    float barHeight = 20f;
    float x = 10f;
    float y = 35f;

    // Background bar (dark blue - missing EXP)
    Raylib.DrawRectangle((int)x, (int)y, (int)barWidth, (int)barHeight, new Color(50, 50, 150, 255));

    // EXP bar (blue - current EXP)
    float expPercent = player.CurrentEXP / player.NextLevelEXP;
    Raylib.DrawRectangle((int)x, (int)y, (int)(barWidth * expPercent), (int)barHeight, Color.Blue);

    // Border
    Raylib.DrawRectangleLines((int)x, (int)y, (int)barWidth, (int)barHeight, Color.White);

    // Text
    Raylib.DrawText($"{player.CurrentEXP:F0}/{player.NextLevelEXP:F0}", (int)(x + 5), (int)(y + 2), 16, Color.White);
}

void FireAtNearestEnemy()
{
    if (enemies.Count == 0) return;

    // Tìm quái gần nhất
    Enemy nearestEnemy = enemies[0];
    float minDistance = Vector2.Distance(player.Position, nearestEnemy.Position);

    foreach (var enemy in enemies)
    {
        float distance = Vector2.Distance(player.Position, enemy.Position);
        if (distance < minDistance)
        {
            minDistance = distance;
            nearestEnemy = enemy;
        }
    }

    // Tạo đạn hướng tới quái gần nhất
    Vector2 direction = nearestEnemy.Position - player.Position;
    Projectile proj = new Projectile(player.Position, direction, damage: player.ProjectileDamage);
    projectiles.Add(proj);
}

void DrawLevelUpMenu()
{
    // Overlay tối
    Raylib.DrawRectangle(0, 0, 1000, 700, new Color(0, 0, 0, 150));

    // Box menu
    int menuWidth = 600;
    int menuHeight = 450;
    int menuX = (1000 - menuWidth) / 2;
    int menuY = (700 - menuHeight) / 2;

    Raylib.DrawRectangle(menuX, menuY, menuWidth, menuHeight, new Color(30, 30, 60, 255));
    Raylib.DrawRectangleLines(menuX, menuY, menuWidth, menuHeight, Color.White);

    // Title
    string title = $"LEVEL UP! (Level {player.Level})";
    int titleWidth = Raylib.MeasureText(title, 32);
    Raylib.DrawText(title, menuX + (menuWidth - titleWidth) / 2, menuY + 20, 32, Color.Yellow);

    // Draw 3 upgrade options
    int optionHeight = 100;
    int optionSpacing = 20;
    int startY = menuY + 80;

    for (int i = 0; i < levelUpOptions.Count; i++)
    {
        DrawUpgradeOption(i, levelUpOptions[i], menuX + 30, startY + i * (optionHeight + optionSpacing), 
                         menuWidth - 60, optionHeight);
    }

    // Instructions
    string instructions = "Press 1, 2, or 3 to select";
    int instructionsWidth = Raylib.MeasureText(instructions, 20);
    Raylib.DrawText(instructions, menuX + (menuWidth - instructionsWidth) / 2, 
                   menuY + menuHeight - 40, 20, Color.Green);
}

void DrawUpgradeOption(int index, PowerUp powerUp, int x, int y, int width, int height)
{
    Color bgColor = new Color(50, 50, 100, 255);
    Color borderColor = Color.White;
    Color textColor = Color.White;

    Raylib.DrawRectangle(x, y, width, height, bgColor);
    Raylib.DrawRectangleLines(x, y, width, height, borderColor);

    // Option number
    string numberText = $"{index + 1}";
    Raylib.DrawText(numberText, x + 15, y + 10, 28, Color.Yellow);

    // Upgrade name (in English to avoid encoding issues)
    Raylib.DrawText(powerUp.Name, x + 60, y + 10, 20, new Color(0, 255, 255, 255));

    // Upgrade description (in English)
    Raylib.DrawText(powerUp.Description, x + 60, y + 35, 14, textColor);
}

void DrawTimer()
{
    int minutes = (int)gameTimer / 60;
    int seconds = (int)gameTimer % 60;
    string timeText = $"{minutes:00}:{seconds:00}";

    // Background
    Raylib.DrawRectangle(850, 10, 140, 50, new Color(30, 30, 60, 200));
    Raylib.DrawRectangleLines(850, 10, 140, 50, Color.White);

    // Time text
    int textWidth = Raylib.MeasureText(timeText, 32);
    Raylib.DrawText(timeText, 870 + (100 - textWidth) / 2, 15, 32, Color.Yellow);
}

void DrawPauseButton()
{
    Rectangle button = new Rectangle(865, 75, 110, 34);
    Color bg = gameState == GameState.Paused ? new Color(80, 80, 0, 255) : new Color(45, 45, 80, 255);
    Raylib.DrawRectangleRec(button, bg);
    Raylib.DrawRectangleLinesEx(button, 2, Color.White);

    string label = gameState == GameState.Paused ? "Resume" : "Pause";
    int width = Raylib.MeasureText(label, 20);
    Raylib.DrawText(label, (int)(button.X + (button.Width - width) / 2), (int)button.Y + 5, 20, Color.White);
}

void DrawPauseScreen()
{
    Raylib.DrawRectangle(0, 0, 1000, 700, new Color(0, 0, 0, 150));

    int boxWidth = 420;
    int boxHeight = 200;
    int boxX = (1000 - boxWidth) / 2;
    int boxY = (700 - boxHeight) / 2;

    Raylib.DrawRectangle(boxX, boxY, boxWidth, boxHeight, new Color(25, 25, 50, 240));
    Raylib.DrawRectangleLines(boxX, boxY, boxWidth, boxHeight, Color.White);

    string title = "PAUSED";
    int titleWidth = Raylib.MeasureText(title, 40);
    Raylib.DrawText(title, boxX + (boxWidth - titleWidth) / 2, boxY + 40, 40, Color.Yellow);

    string info = "Press P or click the button to resume";
    int infoWidth = Raylib.MeasureText(info, 20);
    Raylib.DrawText(info, boxX + (boxWidth - infoWidth) / 2, boxY + 110, 20, Color.White);
}

void DrawGameOverScreen()
{
    // Overlay tối
    Raylib.DrawRectangle(0, 0, 1000, 700, new Color(0, 0, 0, 200));

    // Box
    int boxWidth = 500;
    int boxHeight = 300;
    int boxX = (1000 - boxWidth) / 2;
    int boxY = (700 - boxHeight) / 2;

    Raylib.DrawRectangle(boxX, boxY, boxWidth, boxHeight, new Color(100, 0, 0, 255));
    Raylib.DrawRectangleLines(boxX, boxY, boxWidth, boxHeight, Color.Red);

    // Title
    string title = "GAME OVER";
    int titleWidth = Raylib.MeasureText(title, 48);
    Raylib.DrawText(title, boxX + (boxWidth - titleWidth) / 2, boxY + 50, 48, Color.Red);

    // Stats
    string stats = $"Level: {player.Level} | EXP: {player.CurrentEXP:F0}";
    int statsWidth = Raylib.MeasureText(stats, 24);
    Raylib.DrawText(stats, boxX + (boxWidth - statsWidth) / 2, boxY + 140, 24, Color.White);

    // Restart instruction
    string restart = "Press R to play again";
    int restartWidth = Raylib.MeasureText(restart, 24);
    Raylib.DrawText(restart, boxX + (boxWidth - restartWidth) / 2, boxY + 230, 24, Color.Green);
}

void DrawVictoryScreen()
{
    // Overlay tối
    Raylib.DrawRectangle(0, 0, 1000, 700, new Color(0, 0, 0, 200));

    // Box
    int boxWidth = 500;
    int boxHeight = 300;
    int boxX = (1000 - boxWidth) / 2;
    int boxY = (700 - boxHeight) / 2;

    Raylib.DrawRectangle(boxX, boxY, boxWidth, boxHeight, new Color(0, 100, 0, 255));
    Raylib.DrawRectangleLines(boxX, boxY, boxWidth, boxHeight, Color.Green);

    // Title
    string title = "VICTORY!";
    int titleWidth = Raylib.MeasureText(title, 48);
    Raylib.DrawText(title, boxX + (boxWidth - titleWidth) / 2, boxY + 50, 48, Color.Green);

    // Stats
    string stats = $"Level: {player.Level} | EXP: {player.CurrentEXP:F0}";
    int statsWidth = Raylib.MeasureText(stats, 24);
    Raylib.DrawText(stats, boxX + (boxWidth - statsWidth) / 2, boxY + 140, 24, Color.White);

    // Restart instruction
    string restart = "Press R to play again";
    int restartWidth = Raylib.MeasureText(restart, 24);
    Raylib.DrawText(restart, boxX + (boxWidth - restartWidth) / 2, boxY + 230, 24, Color.Yellow);
}

void SpawnBoss()
{
    Random random = new Random();
    float x, y;

    // Spawn at random edge
    int side = random.Next(4);
    switch (side)
    {
        case 0: // Top
            x = random.Next(200, 800);
            y = -30;
            break;
        case 1: // Bottom
            x = random.Next(200, 800);
            y = 730;
            break;
        case 2: // Left
            x = -30;
            y = random.Next(200, 500);
            break;
        default: // Right
            x = 1030;
            y = random.Next(200, 500);
            break;
    }

    enemies.Add(new Boss(x, y));
}
