using System.Numerics;
using Raylib_cs;

namespace MiniSurvivors
{
    public class Map
    {
        public int Width { get; }
        public int Height { get; }
        public List<Rectangle> Obstacles { get; }

        private readonly Random random = new Random();

        public Map(int width, int height)
        {
            Width = width;
            Height = height;
            Obstacles = GenerateObstacles();
        }

        private List<Rectangle> GenerateObstacles()
        {
            var result = new List<Rectangle>();

            Rectangle safeZone = new Rectangle(420, 250, 160, 200);

            // Tạo các vật cản nhỏ, không đối xứng, không quá lớn.
            for (int i = 0; i < 12; i++)
            {
                int w = random.Next(20, 55);
                int h = random.Next(20, 55);
                int x = random.Next(50, Width - 110);
                int y = random.Next(40, Height - 90);

                Rectangle rect = new Rectangle(x, y, w, h);
                if (Raylib.CheckCollisionRecs(rect, safeZone) || IsTooCloseToEdge(rect))
                {
                    i--;
                    continue;
                }

                result.Add(rect);
            }

            // Thêm vài hình L nhưng tuyệt đối không chạm phần spawn
            AddLShape(result, 150, 110, 55, 45, 25, 20, safeZone);
            AddLShape(result, 690, 110, 60, 40, 25, 20, safeZone);
            AddLShape(result, 180, 500, 50, 55, 30, 20, safeZone);
            AddLShape(result, 740, 500, 55, 60, 25, 20, safeZone);
            AddLShape(result, 500, 310, 45, 50, 25, 15, safeZone);

            return result;
        }

        private void AddLShape(List<Rectangle> list, int x, int y, int width, int height, int branchWidth, int branchHeight, Rectangle safeZone)
        {
            Rectangle main = new Rectangle(x, y, width, height);
            Rectangle extra = new Rectangle(x + width - branchWidth, y + height - branchHeight, branchWidth, branchHeight);

            if (!IsTooCloseToEdge(main) && !IsTooCloseToEdge(extra) &&
                !Raylib.CheckCollisionRecs(main, safeZone) && !Raylib.CheckCollisionRecs(extra, safeZone))
            {
                list.Add(main);
                list.Add(extra);
            }
        }

        private bool IsTooCloseToEdge(Rectangle rect)
        {
            return rect.X < 30 || rect.Y < 30 || rect.X + rect.Width > Width - 30 || rect.Y + rect.Height > Height - 30;
        }

        public void Draw()
        {
            Raylib.DrawRectangle(0, 0, Width, Height, new Color(20, 40, 20, 255));
            Raylib.DrawRectangle(0, 0, Width, Height, new Color(25, 60, 30, 40));

            for (int x = 0; x < Width; x += 50)
            {
                Raylib.DrawLine(x, 0, x, Height, new Color(80, 120, 80, 80));
            }

            for (int y = 0; y < Height; y += 50)
            {
                Raylib.DrawLine(0, y, Width, y, new Color(80, 120, 80, 80));
            }

            foreach (var obstacle in Obstacles)
            {
                Raylib.DrawRectangleRec(obstacle, new Color(92, 70, 48, 255));
                Raylib.DrawRectangleLinesEx(obstacle, 2, new Color(220, 180, 120, 255));
            }

            DrawDecor();
        }

        private void DrawDecor()
        {
            var trees = new[]
            {
                new Rectangle(35, 30, 18, 18),
                new Rectangle(950, 35, 18, 18),
                new Rectangle(40, 640, 18, 18),
                new Rectangle(945, 640, 18, 18),
                new Rectangle(470, 30, 18, 18),
                new Rectangle(470, 650, 18, 18),
            };

            foreach (var tree in trees)
            {
                Raylib.DrawCircle((int)tree.X + 9, (int)tree.Y + 9, 10, new Color(40, 110, 50, 255));
                Raylib.DrawCircle((int)tree.X + 9, (int)tree.Y + 9, 7, new Color(70, 180, 80, 255));
            }
        }

        public bool IsBlocked(Vector2 position, float radius)
        {
            Rectangle hitbox = new Rectangle(position.X - radius, position.Y - radius, radius * 2, radius * 2);

            foreach (var obstacle in Obstacles)
            {
                if (Raylib.CheckCollisionRecs(hitbox, obstacle))
                {
                    return true;
                }
            }

            return false;
        }

        public bool IsInsideSafeSpawnZone(Vector2 position, float radius)
        {
            Rectangle safeZone = new Rectangle(420, 250, 160, 200);
            Rectangle hitbox = new Rectangle(position.X - radius, position.Y - radius, radius * 2, radius * 2);
            return Raylib.CheckCollisionRecs(hitbox, safeZone);
        }
    }
}
