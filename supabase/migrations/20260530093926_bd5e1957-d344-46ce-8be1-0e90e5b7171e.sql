
-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  student_id TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- Locations (campus places)
CREATE TYPE public.location_category AS ENUM ('building','library','lab','cafeteria','parking','sports','hostel','admin','classroom');

CREATE TABLE public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category public.location_category NOT NULL,
  description TEXT,
  building_code TEXT,
  floor TEXT,
  capacity INT,
  opens_at TIME,
  closes_at TIME,
  lat NUMERIC(9,6) NOT NULL,
  lng NUMERIC(9,6) NOT NULL,
  amenities TEXT[] DEFAULT '{}',
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.locations TO anon, authenticated;
GRANT ALL ON public.locations TO service_role;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Locations are public" ON public.locations FOR SELECT TO anon, authenticated USING (true);

-- Resources (bookable rooms / equipment)
CREATE TABLE public.resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES public.locations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  capacity INT,
  is_bookable BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.resources TO anon, authenticated;
GRANT ALL ON public.resources TO service_role;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Resources are public" ON public.resources FOR SELECT TO anon, authenticated USING (true);

-- Bookings
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  purpose TEXT,
  status TEXT NOT NULL DEFAULT 'confirmed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);
CREATE INDEX bookings_resource_time_idx ON public.bookings(resource_id, starts_at, ends_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authed sees booked slots" ON public.bookings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users insert own bookings" ON public.bookings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own bookings" ON public.bookings FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own bookings" ON public.bookings FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Favorites
CREATE TABLE public.favorites (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, location_id)
);
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own favorites" ON public.favorites FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1)));
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Seed locations
INSERT INTO public.locations (name, category, description, building_code, floor, capacity, opens_at, closes_at, lat, lng, amenities) VALUES
('Central Library','library','Main university library with study rooms and digital archives.','LIB-A','1-4',800,'07:00','23:00',12.971599,77.594566,ARRAY['WiFi','Power Outlets','Quiet Zone','Printing']),
('Engineering Block','building','Home of CS, ECE and ME departments.','ENG-1','1-5',1500,'08:00','20:00',12.972100,77.595500,ARRAY['WiFi','Elevator','Cafe']),
('AI & Robotics Lab','lab','Hands-on lab for robotics, ML and IoT projects.','ENG-1','3',40,'09:00','18:00',12.972200,77.595600,ARRAY['WiFi','GPUs','3D Printer']),
('Main Cafeteria','cafeteria','Multi-cuisine cafeteria with seating for 300.','CAF','G',300,'07:30','22:00',12.971000,77.594000,ARRAY['WiFi','Vegetarian','Card Payments']),
('Sports Complex','sports','Indoor courts, gym, and swimming pool.','SPT','1-2',500,'06:00','22:00',12.970500,77.593200,ARRAY['Gym','Pool','Showers']),
('North Parking','parking','Covered parking for 200 vehicles.','PRK-N','G',200,'00:00','23:59',12.973000,77.594800,ARRAY['CCTV','EV Charging']),
('Innovation Hub','classroom','Collaborative classrooms and maker space.','INV','2',120,'08:00','21:00',12.972800,77.596100,ARRAY['WiFi','Smart Boards','Maker Tools']),
('Hostel Block C','hostel','Student residence with 200 rooms.','HOS-C','1-6',400,'00:00','23:59',12.969800,77.596500,ARRAY['WiFi','Laundry','Mess']);

-- Seed bookable resources
INSERT INTO public.resources (location_id, name, resource_type, capacity)
SELECT id, 'Study Room ' || g, 'study_room', 6 FROM public.locations, generate_series(1,4) g WHERE name='Central Library';
INSERT INTO public.resources (location_id, name, resource_type, capacity)
SELECT id, 'GPU Workstation ' || g, 'workstation', 1 FROM public.locations, generate_series(1,3) g WHERE name='AI & Robotics Lab';
INSERT INTO public.resources (location_id, name, resource_type, capacity)
SELECT id, 'Maker Bay ' || g, 'maker_bay', 8 FROM public.locations, generate_series(1,2) g WHERE name='Innovation Hub';
INSERT INTO public.resources (location_id, name, resource_type, capacity)
SELECT id, 'Badminton Court ' || g, 'court', 4 FROM public.locations, generate_series(1,2) g WHERE name='Sports Complex';
