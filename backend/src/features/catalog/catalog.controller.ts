import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query } from '@nestjs/common';
import type { Actor } from '../../common/actor.js';
import { arrangement, uuid, type Arrangement } from '../../common/fields.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { Allow, CurrentActor } from '../auth/access.js';
import {
  categoryInput,
  newProductInput,
  productInput,
  productQuery,
  productSwitches,
  type CategoryInput,
  type NewProductInput,
  type ProductInput,
  type ProductQuery,
  type ProductSwitches,
} from './catalog.schema.js';
import { CatalogService } from './catalog.service.js';
import { MenuService } from './menu.service.js';

const idParam = new ZodPipe(uuid);

@Controller()
export class MenuController {
  constructor(private readonly menu: MenuService) {}

  @Get('menu')
  all() {
    return this.menu.menu();
  }

  @Get('menu/:slug')
  one(@Param('slug') slug: string) {
    return this.menu.product(slug);
  }
}

@Controller('admin')
@Allow('catalog.manage')
export class CatalogAdminController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('categories')
  @Allow('catalog.manage', 'stock.manage', 'offers.manage', 'orders.manage')
  categories() {
    return this.catalog.listCategories();
  }

  @Post('categories')
  createCategory(@Body(new ZodPipe(categoryInput)) body: CategoryInput, @CurrentActor() actor: Actor) {
    return this.catalog.createCategory(body, actor);
  }

  @Put('categories/order')
  @HttpCode(204)
  arrangeCategories(@Body(new ZodPipe(arrangement)) { ids }: Arrangement, @CurrentActor() actor: Actor) {
    return this.catalog.arrangeCategories(ids, actor);
  }

  @Put('categories/:id')
  updateCategory(@Param('id', idParam) id: string, @Body(new ZodPipe(categoryInput)) body: CategoryInput, @CurrentActor() actor: Actor) {
    return this.catalog.updateCategory(id, body, actor);
  }

  @Delete('categories/:id')
  @HttpCode(204)
  removeCategory(@Param('id', idParam) id: string, @CurrentActor() actor: Actor) {
    return this.catalog.removeCategory(id, actor);
  }

  @Get('products')
  @Allow('catalog.manage', 'stock.manage')
  products(@Query(new ZodPipe(productQuery)) query: ProductQuery) {
    return this.catalog.listProducts(query);
  }

  @Get('products/names')
  @Allow('catalog.manage', 'stock.manage', 'offers.manage', 'movements.view')
  productNames() {
    return this.catalog.productNames();
  }

  @Get('products/:id')
  product(@Param('id', idParam) id: string) {
    return this.catalog.getProduct(id);
  }

  @Post('products')
  createProduct(@Body(new ZodPipe(newProductInput)) body: NewProductInput, @CurrentActor() actor: Actor) {
    return this.catalog.createProduct(body, actor);
  }

  @Put('products/order')
  @HttpCode(204)
  arrangeProducts(@Body(new ZodPipe(arrangement)) { ids }: Arrangement, @CurrentActor() actor: Actor) {
    return this.catalog.arrangeProducts(ids, actor);
  }

  @Put('products/:id')
  updateProduct(@Param('id', idParam) id: string, @Body(new ZodPipe(productInput)) body: ProductInput, @CurrentActor() actor: Actor) {
    return this.catalog.updateProduct(id, body, actor);
  }

  @Patch('products/:id')
  @Allow('catalog.manage', 'stock.manage')
  switchProduct(@Param('id', idParam) id: string, @Body(new ZodPipe(productSwitches)) body: ProductSwitches, @CurrentActor() actor: Actor) {
    return this.catalog.switchProduct(id, body, actor);
  }

  @Delete('products/:id')
  @HttpCode(204)
  removeProduct(@Param('id', idParam) id: string, @CurrentActor() actor: Actor) {
    return this.catalog.removeProduct(id, actor);
  }
}
