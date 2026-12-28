// hierarchy:
//	root
//	╟══ sun_light
//	╟══ floor
//	╟══	A
//	║	╚══	B
//	║		╚══ C
//	╟══	D
//	║	╚══ light1
//	╚══ light2

static Scene* scene;
static Model* transform_A;
static Model* transform_B;
static Model* transform_C;
static Model* transform_D;
static Model* floor_model;
static Light* light_1;
static Light* light_2;

// ...

GL_entry_point::GL_entry_point(int argc, char* argv[]) : camera(new Camera), deltaTime(0) {
	
	// ...

	Material* shiny_blue_material = new Material(Colour::Blue, Colour(0.75, 0.75, 0.75, 1), Colour::White, 1);
	Material* matt_red_material = new Material(Colour::Red, Colour::Red, Colour::Red, 0.1);
	Material* bight_green_material = new Material(Colour::Green, Colour::Green, Colour::White, 1);
	Material* bight_magenta_material = new Material(Colour::Magenta, Colour::Magenta, Colour::White, 1);

	Mesh* suzanne_mesh = new Mesh("models/suzanne.obj");
	Mesh* cube_mesh = new Mesh("models/cube.obj");
	Mesh* teapot_mesh = new Mesh("models/teapot.obj");

	Texture2D* penguins_texture = Texture2D::FromFileRAW("textures/penguins.raw", 512, 512);
	Texture2D* snail_texture = Texture2D::FromFileBMP("textures/snail.bmp");

	scene = new Scene;

	camera->setScene(scene);

	Light* sun_light = new Light("Sun Lighting", scene->root, Vector3(-6, 10, -2.5));
	sun_light->light_type = Light_Type::Direction;
	sun_light->ambient = Colour::Hex8(0x8B8477FF);
	sun_light->diffuse = Colour::Hex8(0xDF691BFF);
	sun_light->ambient = Colour::Hex8(0x87692EFF);

	floor_model = new Model("floor", scene->root, Vector3(0, -5, 0), Quaternion::Identity, Vector3(100, 1, 100));
	floor_model->setMesh(cube_mesh);
	floor_model->setTexture(snail_texture);

	transform_A = new Model("green suzanne", scene->root, Vector3(5, -1, -5));
	transform_A->local_scale = Vector3::One * 0.5;
	transform_A->setMesh(suzanne_mesh);
	transform_A->setMaterial(bight_green_material);

	transform_B = new Model("cube", transform_A, Vector3(0, 0, -10));
	transform_B->local_scale = Vector3::One * 10;
	transform_B->setMesh(cube_mesh);
	transform_B->setMaterial(bight_magenta_material);
	transform_B->setTexture(penguins_texture);

	transform_C = new Model("red suzanne", scene->root, Vector3(-3, -3, -4));
	transform_C->setParent(transform_B); // changed C's parent from root to B.
	transform_C->local_scale = Vector3::One * 0.2;
	transform_C->setMaterial(matt_red_material);
	transform_C->setMesh(suzanne_mesh);

	transform_D = new Model("tea pot", scene->root);
	transform_D->local_position = Vector3::Back * 5 + Vector3::Left * 2 + Vector3::Down * 2;
	transform_D->setMesh(teapot_mesh);
	transform_D->setTexture(snail_texture);
	transform_D->setMaterial(shiny_blue_material);

	light_1 = new Light("green light", transform_D, Vector3(-2, 0, 0.5));
	light_1->light_type = Light_Type::Position;
	light_1->diffuse = Colour(0.026f, 0.210f, 0.026f, 1.000f);
	light_1->specular = Colour(0.022f, 1.000f, 0.271f, 1.000f);
	light_1->ambient = Colour(0.109f, 0.133f, 0.066f, 1.000f);
	light_1->falloff = 0.922;

	light_2 = new Light("pink light", scene->root, Vector3(-20, -10, 1));
	light_2->light_type = Light_Type::Position;
	light_2->specular = Colour(0.200f, 0.000f, 0.000f, 1.000f);
	light_2->diffuse = Colour(0.200f, 0.000f, 0.000f, 1.000f);
	light_2->ambient = Colour(1.000f, 0.210f, 0.210f, 1.000f);
	light_2->falloff = 0.889;
	
	// ...
}