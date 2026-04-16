var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
import { IsString, IsObject, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
let CartExportMetadataDto = (() => {
    let _userAgent_decorators;
    let _userAgent_initializers = [];
    let _userAgent_extraInitializers = [];
    let _platform_decorators;
    let _platform_initializers = [];
    let _platform_extraInitializers = [];
    return class CartExportMetadataDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _userAgent_decorators = [ApiPropertyOptional({
                    description: 'User agent du navigateur',
                    example: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                }), IsOptional(), IsString()];
            _platform_decorators = [ApiPropertyOptional({
                    description: 'Plateforme du client',
                    example: 'Win32',
                }), IsOptional(), IsString()];
            __esDecorate(null, null, _userAgent_decorators, { kind: "field", name: "userAgent", static: false, private: false, access: { has: obj => "userAgent" in obj, get: obj => obj.userAgent, set: (obj, value) => { obj.userAgent = value; } }, metadata: _metadata }, _userAgent_initializers, _userAgent_extraInitializers);
            __esDecorate(null, null, _platform_decorators, { kind: "field", name: "platform", static: false, private: false, access: { has: obj => "platform" in obj, get: obj => obj.platform, set: (obj, value) => { obj.platform = value; } }, metadata: _metadata }, _platform_initializers, _platform_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        userAgent = __runInitializers(this, _userAgent_initializers, void 0);
        platform = (__runInitializers(this, _userAgent_extraInitializers), __runInitializers(this, _platform_initializers, void 0));
        constructor() {
            __runInitializers(this, _platform_extraInitializers);
        }
    };
})();
export { CartExportMetadataDto };
let CartExportDto = (() => {
    let _version_decorators;
    let _version_initializers = [];
    let _version_extraInitializers = [];
    let _exportedAt_decorators;
    let _exportedAt_initializers = [];
    let _exportedAt_extraInitializers = [];
    let _cart_decorators;
    let _cart_initializers = [];
    let _cart_extraInitializers = [];
    let _metadata_decorators;
    let _metadata_initializers = [];
    let _metadata_extraInitializers = [];
    return class CartExportDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _version_decorators = [ApiPropertyOptional({
                    description: "Version du format d'export",
                    example: '1.0.0',
                }), IsString({ message: 'La version est requise' })];
            _exportedAt_decorators = [ApiProperty({
                    description: "Date d'export au format ISO",
                    example: '2024-01-15T10:30:00.000Z',
                }), IsString({ message: "La date d'export doit être au format ISO" })];
            _cart_decorators = [ApiProperty({
                    description: 'Données du panier',
                    type: Object,
                }), IsObject({ message: 'Les données du panier sont requises' })];
            _metadata_decorators = [ApiPropertyOptional({
                    description: "Métadonnées de l'export",
                    type: CartExportMetadataDto,
                }), IsOptional()];
            __esDecorate(null, null, _version_decorators, { kind: "field", name: "version", static: false, private: false, access: { has: obj => "version" in obj, get: obj => obj.version, set: (obj, value) => { obj.version = value; } }, metadata: _metadata }, _version_initializers, _version_extraInitializers);
            __esDecorate(null, null, _exportedAt_decorators, { kind: "field", name: "exportedAt", static: false, private: false, access: { has: obj => "exportedAt" in obj, get: obj => obj.exportedAt, set: (obj, value) => { obj.exportedAt = value; } }, metadata: _metadata }, _exportedAt_initializers, _exportedAt_extraInitializers);
            __esDecorate(null, null, _cart_decorators, { kind: "field", name: "cart", static: false, private: false, access: { has: obj => "cart" in obj, get: obj => obj.cart, set: (obj, value) => { obj.cart = value; } }, metadata: _metadata }, _cart_initializers, _cart_extraInitializers);
            __esDecorate(null, null, _metadata_decorators, { kind: "field", name: "metadata", static: false, private: false, access: { has: obj => "metadata" in obj, get: obj => obj.metadata, set: (obj, value) => { obj.metadata = value; } }, metadata: _metadata }, _metadata_initializers, _metadata_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        version = __runInitializers(this, _version_initializers, void 0);
        exportedAt = (__runInitializers(this, _version_extraInitializers), __runInitializers(this, _exportedAt_initializers, void 0));
        cart = (__runInitializers(this, _exportedAt_extraInitializers), __runInitializers(this, _cart_initializers, void 0));
        metadata = (__runInitializers(this, _cart_extraInitializers), __runInitializers(this, _metadata_initializers, void 0));
        constructor() {
            __runInitializers(this, _metadata_extraInitializers);
        }
    };
})();
export { CartExportDto };
